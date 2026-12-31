// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import "server-only";
import { env } from "@/config/env";

export const hasWhatsApp = (): boolean => Boolean(env.WHATSAPP_TOKEN && env.WHATSAPP_PHONE_ID && env.WHATSAPP_APP_SECRET);
const GRAPH = "https://graph.facebook.com/v23.0";

async function send(to: string, message: object): Promise<boolean> {
  if (!hasWhatsApp()) return false;
  const res = await fetch(`${GRAPH}/${env.WHATSAPP_PHONE_ID}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${env.WHATSAPP_TOKEN}` },
    body: JSON.stringify({ messaging_product: "whatsapp", to: to.length === 10 ? `91${to}` : to, ...message }),
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null);
  if (res && !res.ok) console.error("whatsapp", res.status);
  return Boolean(res?.ok);
}

/** Only works within 24 hours of the person's last message; WhatsApp's rule. */
export const sendText = (to: string, text: string) => send(to, { type: "text", text: { body: text.slice(0, 4000), preview_url: false } });
export const sendButtons = (to: string, text: string, buttons: { id: string; title: string }[]) =>
  send(to, { type: "interactive", interactive: { type: "button", body: { text: text.slice(0, 1000) }, action: { buttons: buttons.map((b) => ({ type: "reply", reply: b })) } } });
export const sendPdf = (to: string, link: string, caption: string) => send(to, { type: "document", document: { link, filename: "yatranama-trip.pdf", caption } });
/** Any time, but the words must be approved by WhatsApp first (docs/engineering/ten-phases.md). */
export const sendTemplate = (to: string, name: string, words: string[], buttons: string[] = []) =>
  send(to, { type: "template", template: { name, language: { code: "en" }, components: [{ type: "body", parameters: words.map((text) => ({ type: "text", text })) }, ...buttons.map((payload, index) => ({ type: "button", sub_type: "quick_reply", index: String(index), parameters: [{ type: "payload", payload }] }))] } });
