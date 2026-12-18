// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { guardApiRequest } from "@/lib/security/api-guard";
import { normalizeIndianMobile } from "@/lib/security/input";
import { enabledChannels, sendAlert } from "@/lib/sos/alert-channels";

/**
 * GET -> { channels } (which free/paid channels are switched on).
 * POST { phones, emails, telegramCodes, subject, message } -> { sent, byChannel }.
 * Alerts up to five trusted contacts from the server (lib/sos/alert-channels.ts).
 * Each address may send three alerts per ten minutes, so this can't be used to
 * spam people. When nothing was sent, the SOS screen opens the phone's SMS app.
 */

const WINDOW_MS = 10 * 60_000;
const MAX_ALERTS = 3;
const recent = new Map<string, number[]>();
const EMAIL = /^[^\s@<>]{1,64}@[^\s@<>]{1,190}\.[a-z]{2,}$/i;
const CODE = /^[A-Za-z0-9_-]{16,40}$/;

function allow(ip: string, now = Date.now()): boolean {
  const hits = (recent.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (hits.length >= MAX_ALERTS) return false;
  hits.push(now);
  recent.set(ip, hits);
  if (recent.size > 5000) recent.delete(recent.keys().next().value!);
  return true;
}

const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

export async function GET(request: Request): Promise<Response> {
  const blocked = guardApiRequest(request);
  if (blocked) return blocked;
  return Response.json({ channels: enabledChannels() });
}

export async function POST(request: Request): Promise<Response> {
  const blocked = guardApiRequest(request, { maxBodyBytes: 4096 });
  if (blocked) return blocked;
  if (enabledChannels().length === 0) return Response.json({ sent: 0, byChannel: {} });
  const b = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const target = {
    phones: strings(b?.phones).map((p) => normalizeIndianMobile(p)).filter((p): p is string => Boolean(p)).slice(0, 5),
    emails: strings(b?.emails).filter((e) => EMAIL.test(e)).slice(0, 5),
    telegramCodes: strings(b?.telegramCodes).filter((c) => CODE.test(c)).slice(0, 5),
  };
  const message = typeof b?.message === "string" ? b.message.slice(0, 800) : "";
  const subject = typeof b?.subject === "string" ? b.subject.slice(0, 120) : "SOS alert";
  if (!message || target.phones.length + target.emails.length + target.telegramCodes.length === 0) {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!allow(ip)) return Response.json({ error: "Too many alerts", sent: 0 }, { status: 429 });
  const byChannel = await sendAlert(target, subject, message);
  const sent = Object.values(byChannel).reduce((a, n) => a + n, 0);
  return Response.json({ sent, byChannel });
}
