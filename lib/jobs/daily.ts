// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import "server-only";
import { gzipSync } from "node:zlib";
import { env } from "@/config/env";
import { todayInIndia } from "@/lib/data/festivals";
import { newKey, site } from "@/lib/db/site-db";
import { SITE_URL } from "@/lib/geo/directions-url";
import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { hasWhatsApp, sendTemplate } from "@/lib/whatsapp/send";
import { confirmLink } from "@/features/vendors/vendor";
import { postsFor } from "./channel-posts";

/** Days since the WhatsApp token was made. Meta's temporary user tokens last 60. */
export const tokenAge = (made: string | undefined, today: string) => (made ? Math.floor((Date.parse(today) - Date.parse(made)) / 86_400_000) : null);

async function vendors(): Promise<string> {
  const due = await site<{ id: string; name: string; phone: string }[]>("vendor_nudge");
  for (const v of due) {
    const key = newKey();
    await site("vendor_paid", { p_id: v.id, p_confirm: key });
    await sendTemplate(v.phone, "vendor_confirm", [v.name, confirmLink(SITE_URL, v.id, key)]);
  }
  return `${due.length} reminded`;
}
async function questions(): Promise<string> {
  if (!hasWhatsApp()) return "WhatsApp is not set up";
  const due = await site<{ id: string; phone: string; title: string }[]>("after_due");
  await Promise.all(due.map((t) => sendTemplate(t.phone, "trip_after", [t.title], [`went:${t.id}:yes`, `went:${t.id}:closed`, `went:${t.id}:no`])));
  return `${due.length} asked`;
}
async function posts(today: string): Promise<string> {
  const list = postsFor(today, await getPlaceProvider("lucknow").getAllPlaces("lucknow"), SITE_URL);
  await site("channel_add", { p_posts: list });
  return `${list.length} posts ready to paste`;
}
/** Sends the weekly copy to a small script in Arslan's own Google Drive (docs/engineering/ten-phases.md). */
async function backup(today: string): Promise<string> {
  if (!env.BACKUP_URL || !env.BACKUP_KEY) return "Google Drive is not set up";
  const copy = gzipSync(JSON.stringify(await site("weekly_copy", {}, 30_000))).toString("base64");
  const res = await fetch(env.BACKUP_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key: env.BACKUP_KEY, name: `yatranama-${today}.json.gz`, data: copy }), signal: AbortSignal.timeout(30_000) });
  if (!res.ok || (await res.text()).trim() !== "ok") throw new Error(`Drive said no (${res.status})`);
  return `${Math.ceil(copy.length / 1024)} KB saved`;
}
async function token(today: string): Promise<string> {
  const age = tokenAge(env.WHATSAPP_TOKEN_MADE, today);
  if (age !== null && age >= 55) throw new Error(`The WhatsApp token is ${age} days old. Make a new one before day 60.`);
  return age === null ? "no token date set" : `day ${age}`;
}

/** Everything that runs once a day. One job failing never stops the next, and each leaves a line for /dashboard. */
export async function runDaily(today = todayInIndia()): Promise<Record<string, string>> {
  const sunday = new Date(today).getUTCDay() === 0;
  const jobs: [string, () => Promise<string>][] = [["vendors", vendors], ["questions", questions], ["token", () => token(today)], ...(sunday ? ([["posts", () => posts(today)], ["backup", () => backup(today)]] as [string, () => Promise<string>][]) : [])];
  const said: Record<string, string> = {};
  for (const [name, run] of jobs) {
    const [ok, note] = await run().then((n) => [true, n] as const, (e: Error) => [false, e.message] as const);
    said[name] = note;
    if (!ok) console.error("daily", name, note);
    await site("job_note", { p_job: name, p_ok: ok, p_note: note }).catch(() => {});
  }
  return said;
}
