// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { api } from "@/lib/server/api";
import { clientIp, guardApiRequest } from "@/lib/security/api-guard";
import { normalizeIndianMobile } from "@/lib/security/input";
import { takeSharedSlot } from "@/lib/security/shared-limit";
import { enabledChannels, sendAlert } from "@/lib/sos/alert-channels";

/**
 * GET -> { channels } (which free/paid channels are switched on).
 * POST { phones, emails, subject, message } -> { sent, byChannel }.
 * Alerts up to five trusted contacts from the server (lib/sos/alert-channels.ts).
 * Each address may send three alerts per ten minutes, so this can't be used to
 * spam people. When nothing was sent, the SOS screen opens the phone's SMS app.
 */

const WINDOW_MS = 10 * 60_000;
const MAX_ALERTS = 3;
const recent = new Map<string, number[]>();
const EMAIL = /^[^\s@<>]{1,64}@[^\s@<>]{1,190}\.[a-z]{2,}$/i;

function allow(ip: string, now = Date.now()): boolean {
  const hits = (recent.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (hits.length >= MAX_ALERTS) return false;
  hits.push(now);
  recent.set(ip, hits);
  if (recent.size > 5000) recent.delete(recent.keys().next().value!);
  return true;
}

const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

export const GET = api("sos/alert", async (request: Request) => {
  const blocked = await guardApiRequest(request);
  if (blocked) return blocked;
  return Response.json({ channels: enabledChannels() });
});

export const POST = api("sos/alert", async (request: Request) => {
  const blocked = await guardApiRequest(request, { maxBodyBytes: 4096 });
  if (blocked) return blocked;
  if (enabledChannels().length === 0) return Response.json({ sent: 0, byChannel: {} });
  const b = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const target = {
    phones: strings(b?.phones).map((p) => normalizeIndianMobile(p)).filter((p): p is string => Boolean(p)).slice(0, 5),
    emails: strings(b?.emails).filter((e) => EMAIL.test(e)).slice(0, 5),
  };
  const message = typeof b?.message === "string" ? b.message.slice(0, 800) : "";
  const subject = typeof b?.subject === "string" ? b.subject.slice(0, 120) : "SOS alert";
  if (!message || target.phones.length + target.emails.length === 0) {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }
  const ip = clientIp(request);
  if (!allow(ip) || (await takeSharedSlot("sos-alert", ip, MAX_ALERTS, WINDOW_MS / 1000)) > 0) return Response.json({ error: "Too many alerts", sent: 0 }, { status: 429 });
  const byChannel = await sendAlert(target, subject, message);
  const sent = Object.values(byChannel).reduce((a, n) => a + n, 0);
  return Response.json({ sent, byChannel });
});
