// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "@/config/env";
import { answer } from "@/lib/bot/answer";
import { tripPdf } from "@/lib/bot/pdf";
import { MAX_WORDS, SAY, tripText, type BotReply } from "@/lib/bot/trip";
import { isDeviceId as isId } from "@/lib/db/preferences-db";
import { site, whoIs } from "@/lib/db/site-db";
import { SITE_URL } from "@/lib/geo/directions-url";
import { hasPayments } from "@/lib/pay/razorpay";
import { startPayment } from "@/lib/pay/settle";
import { sendButtons, sendPdf, sendText } from "./send";

export interface Incoming { id: string; from: string; type: string; text?: { body: string }; interactive?: { button_reply?: { id: string } }; button?: { payload?: string } }
interface Hook { entry?: { changes?: { value?: { messages?: Incoming[] } }[] }[] }

export function signedByWhatsApp(raw: string, header: string | null, secret = env.WHATSAPP_APP_SECRET): boolean {
  if (!secret || !header) return false;
  const ours = Buffer.from(`sha256=${createHmac("sha256", secret).update(raw).digest("hex")}`);
  const theirs = Buffer.from(header);
  return ours.length === theirs.length && timingSafeEqual(ours, theirs);
}
export const messagesIn = (body: unknown): Incoming[] => ((body as Hook)?.entry ?? []).flatMap((e) => e.changes ?? []).flatMap((c) => c.value?.messages ?? []);

const HELLO = "Namaste! Send your trip in one line: days, city, budget and one thing you love. Like this: 2 days in Varanasi, ₹4,000, weaving and street food.\n\nSend DELETE to erase everything we keep about you.";

async function reply(phone: string, r: BotReply): Promise<void> {
  if (r.kind !== "trip") {
    let text: string = r.text;
    if (r.kind === "clarify") {
      // The first unclear message gets the question, the next one "try again".
      const n = await site<number>("bot_unclear", { p_who: whoIs("whatsapp", phone), p_yes: true }).catch(() => 1);
      if (n > 1) text = SAY.again;
    }
    if (r.kind === "pay" && hasPayments()) {
      const url = await startPayment({ kind: "pro", who: whoIs("whatsapp", phone) }).catch(() => null);
      if (url) text += ` Pay here, then send your trip again: ${url}`;
    }
    await sendText(phone, text);
    return;
  }
  const link = r.id ? `${SITE_URL}/t/${r.id}` : SITE_URL;
  const whole = tripText(r.trip, link);
  await sendText(phone, whole.length <= 3900 ? whole : `${whole.slice(0, 3700)}…\n\nThe rest is here: ${link}`);
  if (r.id && tripPdf(r.trip)) await sendPdf(phone, `${link}/pdf`, r.trip.title);
}

/** The buttons under the three questions: "went:<trip>:<yes|closed|no>" and "rate:<trip>:<1-3>". */
async function pressed(phone: string, id: string): Promise<void> {
  const [what, trip, value] = id.split(":");
  if (!isId(trip)) return;
  const save = (p: object) => site("trip_after", { p_id: trip, p_owner: null, p_who: whoIs("whatsapp", phone), p_went: null, p_rating: null, p_note: null, ...p });
  if (what === "went") {
    await save({ p_went: value !== "no", p_note: value === "closed" ? "Some places were closed" : null });
    if (value === "no") return void (await sendText(phone, "Thanks for telling us. Send a new trip any time."));
    await sendButtons(phone, "How was it?", [{ id: `rate:${trip}:3`, title: "😊 Loved it" }, { id: `rate:${trip}:2`, title: "😐 All right" }, { id: `rate:${trip}:1`, title: "😞 Not good" }]);
  } else if (what === "rate") {
    await save({ p_rating: Number(value) });
    await sendText(phone, "What should we add or remove? Start your message with NOTE, like this: NOTE the chai stall has moved.");
  }
}

/** One message in, one answer out. */
export async function handle(m: Incoming): Promise<void> {
  if (!/^\d{8,15}$/.test(m.from) || !(await site<boolean>("bot_first", { p_id: m.id }))) return;
  const who = whoIs("whatsapp", m.from);
  const button = m.interactive?.button_reply?.id ?? m.button?.payload;
  if (button) return pressed(m.from, button);
  const words = m.text?.body.trim() ?? "";
  if (!words) return void (await sendText(m.from, "I can only read text for now. " + HELLO));
  if (/^delete$/i.test(words)) {
    await site("bot_forget", { p_who: who });
    return void (await sendText(m.from, "Done. Everything we kept about you is deleted."));
  }
  if (/^(hi+|hello|hey|namaste|start|help)[.! ]*$/i.test(words)) return void (await sendText(m.from, HELLO));
  const note = /^note[:\s]+(.{3,})/i.exec(words)?.[1];
  if (note) {
    const trip = await site<string | null>("after_latest", { p_who: who });
    if (trip) await site("trip_after", { p_id: trip, p_owner: null, p_who: who, p_went: null, p_rating: null, p_note: note });
    return void (await sendText(m.from, "Shukriya. We read every note."));
  }
  if (words.length > MAX_WORDS) return void (await sendText(m.from, `Keep it under ${MAX_WORDS} letters.`));
  const r = await answer({ words, channel: "whatsapp", id: m.from, phone: m.from });
  if (r.kind === "down") {
    await site("queue_add", { p_who: who, p_phone: m.from, p_words: words });
    return void (await sendText(m.from, "Maintenance. We kept your trip and will send it when we're back, within the hour."));
  }
  await reply(m.from, r);
}

/** Trips that waited while the AI was down. */
export async function runQueue(): Promise<number> {
  const due = await site<{ id: number; phone: string; words: string }[]>("queue_due");
  for (const q of due) {
    const r = await answer({ words: q.words, channel: "whatsapp", id: q.phone, phone: q.phone, counted: true });
    if (r.kind === "down") break;
    await reply(q.phone, r);
    await site("queue_done", { p_id: q.id });
  }
  return due.length;
}
