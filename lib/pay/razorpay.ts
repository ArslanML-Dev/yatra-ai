// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "@/config/env";

/** True once Arslan has put the Razorpay keys in Vercel. Until then nothing on the site asks for money. */
export const hasPayments = (): boolean => Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET && env.RAZORPAY_WEBHOOK_SECRET);
/** Paying a business through us also needs an account that pays them. */
export const hasPayouts = (): boolean => hasPayments() && Boolean(env.RAZORPAYX_ACCOUNT);

/** Razorpay understood the request and said no. Anything else (network, 5xx, keys) throws a plain Error and is tried again. */
export class Refused extends Error {}

async function razor<T>(path: string, body: object, once?: string): Promise<T> {
  const res = await fetch(`https://api.razorpay.com/v1/${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Basic ${Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString("base64")}`,
      ...(once ? { "X-Payout-Idempotency": once } : {}),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: { description?: string } };
  if (res.status === 400) throw new Refused(data.error?.description ?? "refused");
  if (!res.ok) throw new Error(`razorpay ${path} ${res.status}`);
  return data;
}

/** A payment page on Razorpay's own site, so no card or UPI detail ever reaches ours. Amount in paise. */
export const paymentLink = (p: { id: string; paise: number; what: string; back: string }) =>
  razor<{ id: string; short_url: string }>("payment_links", {
    amount: p.paise, currency: "INR", reference_id: p.id, description: p.what, callback_url: p.back, callback_method: "get", expire_by: Math.floor(Date.now() / 1000) + 86_400,
  });

export interface Payee { id: string; vpa: string; name: string; phone: string }
const account = (v: Payee) => ({ account_type: "vpa", vpa: { address: v.vpa }, contact: { name: v.name.slice(0, 50), contact: v.phone, type: "vendor", reference_id: v.id } });

/** Sends ₹1 to a UPI ID. The answer comes by webhook; `true` means it already arrived. */
export async function sendRupee(v: Payee): Promise<boolean> {
  const r = await razor<Validation>("fund_accounts/validations", { source_account_number: env.RAZORPAYX_ACCOUNT, validation_type: "pennydrop", reference_id: v.id, notes: { vendor: v.id }, fund_account: account(v) });
  return rupeeArrived(r);
}
export interface Validation { status: string; reference_id?: string; notes?: { vendor?: string }; validation_results?: { account_status?: string } }
export const rupeeArrived = (v: Validation): boolean => v.status === "completed" && v.validation_results?.account_status === "active";

export interface Payout { id: string; status: string; reference_id?: string }
/** Pays a business. The same payment and try never pays twice, however often it is asked. */
export const payOut = (v: Payee, paise: number, tries: number) =>
  razor<Payout>("payouts", { account_number: env.RAZORPAYX_ACCOUNT, amount: paise, currency: "INR", mode: "UPI", purpose: "payout", queue_if_low_balance: true, reference_id: v.id, narration: "Yatranama", fund_account: account(v) }, `${v.id}-${tries}`);

/** What a payout's status means for the money: on its way, arrived, or back with us. */
export const payoutMeans = (status: string): "sent" | "settled" | "bounced" =>
  status === "processed" ? "settled" : ["reversed", "failed", "rejected", "cancelled"].includes(status) ? "bounced" : "sent";

export async function refund(paymentId: string): Promise<void> {
  try {
    await razor(`payments/${encodeURIComponent(paymentId)}/refund`, { speed: "normal" });
  } catch (e) {
    if (!(e instanceof Refused && /fully refunded/i.test(e.message))) throw e;
  }
}

export function signedByRazorpay(raw: string, signature: string | null, secret = env.RAZORPAY_WEBHOOK_SECRET): boolean {
  if (!secret || !signature) return false;
  const ours = Buffer.from(createHmac("sha256", secret).update(raw).digest("hex"));
  const theirs = Buffer.from(signature);
  return ours.length === theirs.length && timingSafeEqual(ours, theirs);
}
