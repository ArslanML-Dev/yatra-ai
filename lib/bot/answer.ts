// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import "server-only";
import { newKey, site, whoIs } from "@/lib/db/site-db";
import { hasPayments } from "@/lib/pay/razorpay";
import { planFromSentence } from "./plan";
import { DAILY_LIMIT, SAY, type BotReply, type TripMode } from "./trip";

/** Used only while the database can't be reached. */
const memory = new Map<string, number>();
function takeHere(who: string): string {
  const key = `${who}|${new Date().toISOString().slice(0, 10)}`;
  const n = memory.get(key) ?? 0;
  if (memory.size > 5000) memory.clear();
  memory.set(key, n + 1);
  return n >= DAILY_LIMIT ? "day" : "ok";
}
/** One free trip a month counts only once there is a way to pay for the next. */
const freeTrips = () => (hasPayments() ? 1 : null);

export interface Ask {
  words: string;
  channel: "web" | "whatsapp";
  /** Device id or phone number. */
  id: string;
  mode?: TripMode;
  again?: boolean;
  /** WhatsApp only, for the three questions after the trip. */
  phone?: string;
  /** Already counted: a message taken from the queue. */
  counted?: boolean;
}

export async function answer(ask: Ask): Promise<BotReply> {
  const who = whoIs(ask.channel, ask.id);
  const taken = ask.counted ? "ok" : await site<string>("bot_take", { p_who: who, p_channel: ask.channel, p_day_max: DAILY_LIMIT, p_free: freeTrips() }, 3000).catch(() => takeHere(who));
  if (taken === "day") return { kind: "limit", text: SAY.limit };
  if (taken === "month") return { kind: "pay", text: SAY.pay };
  const reply = await planFromSentence(ask.words, { mode: ask.mode, userKey: who, again: ask.again });
  if (reply.kind !== "trip") return reply;
  const key = newKey();
  const ends = new Date(Date.now() + (reply.trip.days.length + 6) * 86_400_000).toISOString().slice(0, 10);
  const id = await site<string>("bot_save", {
    p_who: who, p_channel: ask.channel, p_title: reply.trip.title, p_cities: reply.trip.cities, p_plan: reply.trip, p_owner: key, p_phone: ask.phone ?? null, p_ends: ends, p_free: freeTrips(),
  }).catch(() => null);
  return id ? { ...reply, id, key } : reply;
}
