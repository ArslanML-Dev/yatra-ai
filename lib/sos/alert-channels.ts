// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import "server-only";
import { telegramChats } from "@/lib/db/preferences-db";

/**
 * Ways the server can send an SOS alert by itself, tried together. Each is
 * switched on by its own environment variables, so a new one (WhatsApp,
 * another SMS gateway) is one more entry in CHANNELS:
 *
 * - telegram: free. TELEGRAM_BOT_TOKEN. Contacts link once via t.me/<bot>?start=<code>.
 * - email: free tier. RESEND_API_KEY and SOS_EMAIL_FROM (a verified sender).
 * - whatsapp: paid slot for later. WHATSAPP_TOKEN and WHATSAPP_PHONE_ID (Meta's
 *   WhatsApp Business Cloud API; first messages to a contact need an approved
 *   template, set WHATSAPP_TEMPLATE). Until then the SOS screen opens a
 *   prefilled WhatsApp chat per contact, which is free and one tap.
 * - sms: paid, optional. TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM.
 *
 * With none set, the SOS screen falls back to the phone's own SMS app.
 */

export interface AlertTarget {
  /** Ten-digit Indian mobile numbers. */
  phones: string[];
  emails: string[];
  telegramCodes: string[];
}

interface Channel {
  name: "telegram" | "email" | "whatsapp" | "sms";
  enabled: () => boolean;
  /** Returns how many people it reached. */
  send: (target: AlertTarget, subject: string, message: string) => Promise<number>;
}

const TIMEOUT = 10_000;

async function countOk(requests: Promise<Response>[]): Promise<number> {
  const results = await Promise.allSettled(requests);
  return results.filter((r) => r.status === "fulfilled" && r.value.ok).length;
}

const telegram: Channel = {
  name: "telegram",
  enabled: () => Boolean(process.env.TELEGRAM_BOT_TOKEN),
  async send(target, _subject, message) {
    if (target.telegramCodes.length === 0) return 0;
    const chats = await telegramChats(target.telegramCodes);
    const url = `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`;
    return countOk(
      chats.map((chat_id) =>
        fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chat_id, text: message, disable_web_page_preview: false }),
          signal: AbortSignal.timeout(TIMEOUT),
        }),
      ),
    );
  },
};

const email: Channel = {
  name: "email",
  enabled: () => Boolean(process.env.RESEND_API_KEY && process.env.SOS_EMAIL_FROM),
  async send(target, subject, message) {
    if (target.emails.length === 0) return 0;
    return countOk(
      target.emails.map((to) =>
        fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
          body: JSON.stringify({ from: process.env.SOS_EMAIL_FROM, to, subject, text: message }),
          signal: AbortSignal.timeout(TIMEOUT),
        }),
      ),
    );
  },
};

const sms: Channel = {
  name: "sms",
  enabled: () => Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM),
  async send(target, _subject, message) {
    const sid = process.env.TWILIO_ACCOUNT_SID!;
    const auth = Buffer.from(`${sid}:${process.env.TWILIO_AUTH_TOKEN}`).toString("base64");
    return countOk(
      target.phones.map((p) =>
        fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`, {
          method: "POST",
          headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ To: `+91${p}`, From: process.env.TWILIO_FROM!, Body: message }),
          signal: AbortSignal.timeout(TIMEOUT),
        }),
      ),
    );
  },
};

const whatsapp: Channel = {
  name: "whatsapp",
  enabled: () => Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_ID),
  async send(target, _subject, message) {
    const url = `https://graph.facebook.com/v21.0/${process.env.WHATSAPP_PHONE_ID}/messages`;
    const template = process.env.WHATSAPP_TEMPLATE;
    return countOk(
      target.phones.map((p) =>
        fetch(url, {
          method: "POST",
          headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
          body: JSON.stringify(
            template
              ? {
                  messaging_product: "whatsapp",
                  to: `91${p}`,
                  type: "template",
                  template: { name: template, language: { code: "en" }, components: [{ type: "body", parameters: [{ type: "text", text: message.slice(0, 900) }] }] },
                }
              : { messaging_product: "whatsapp", to: `91${p}`, type: "text", text: { body: message } },
          ),
          signal: AbortSignal.timeout(TIMEOUT),
        }),
      ),
    );
  },
};

const CHANNELS: Channel[] = [telegram, email, whatsapp, sms];

export function enabledChannels(): Channel["name"][] {
  return CHANNELS.filter((c) => c.enabled()).map((c) => c.name);
}

export async function sendAlert(target: AlertTarget, subject: string, message: string): Promise<Record<string, number>> {
  const active = CHANNELS.filter((c) => c.enabled());
  const counts = await Promise.all(active.map((c) => c.send(target, subject, message).catch(() => 0)));
  return Object.fromEntries(active.map((c, i) => [c.name, counts[i]]));
}
