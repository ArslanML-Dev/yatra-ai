// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { createLocalStore } from "@/lib/utils/local-store";
import { SERVICES, type Situation } from "./situations";
import type { LastKnownLocation, TrustedContact } from "./emergency-storage";

/**
 * One tap in the Android app texts everyone by itself (android/…/SosActivity).
 * No website may do that, so elsewhere the big button opens the phone's
 * message app with the people and the location filled in, and the traveller presses Send.
 */

/** Used when there's no time to say what is happening. */
export const NO_TIME: Situation = { id: "help", label: "I need help now", labelHi: "मुझे मदद चाहिए", icon: "siren", phrase: "I'm in danger and need help right now", service: "police" };

const PACKAGE = "app.yatraai.twa";

/** Which Android app opened the site: 2 is the first one that can send texts. */
export const appVersionStore = createLocalStore("yatra-android-app", (raw) => Number(raw) || 0, 0);
/** The contacts the app was given, as "1234.5678" (last four digits), to notice when they changed. */
export const oneTapStore = createLocalStore("yatra-sos-one-tap", (raw) => String(raw ?? ""), "");

export const digest = (contacts: TrustedContact[]) => contacts.map((c) => c.phone.slice(-4)).join(".");

/** The app adds these to the address when it opens the site. Called on every first load. */
export function rememberApp(search: string): void {
  const params = new URLSearchParams(search);
  const version = Number(params.get("app"));
  if (version > appVersionStore.get()) appVersionStore.set(version);
  const ends = params.get("onetap");
  if (ends && /^[\d.]{4,24}$/.test(ends)) {
    oneTapStore.set(ends);
    if (appVersionStore.get() < 2) appVersionStore.set(2);
  }
}

const intent = (path: string, origin: string) =>
  `intent://${path}#Intent;scheme=yatranama;package=${PACKAGE};S.browser_fallback_url=${encodeURIComponent(`${origin}/app`)};end`;

/** Opens the app's three-second countdown, which then texts everyone. */
export const sosIntent = (situation: Situation, origin: string) => intent(`sos?w=${encodeURIComponent(situation.label)}`, origin);

/** Hands the contacts to the app, which shows them and asks for the owner's yes. */
export function setupIntent(contacts: TrustedContact[], sender: string, origin: string): string {
  const data = JSON.stringify({ s: sender, c: contacts.map((c) => ({ n: c.name, p: c.phone })) });
  return intent(`sos-setup?d=${encodeURIComponent(data).replace(/'/g, "%27")}`, origin);
}

/** A short text: every extra 160 letters is another SMS to pay for and wait on. */
export function smsAlert(situation: Situation, sender: string, location: LastKnownLocation | null, trackUrl?: string): string {
  const time = (at: string) => new Date(at).toLocaleString("en-IN", { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
  return [
    `SOS${sender ? ` from ${sender}` : ""}. ${situation.phrase}.`,
    location ? `My location at ${time(location.at)}: https://maps.google.com/?q=${location.lat.toFixed(5)},${location.lng.toFixed(5)}` : null,
    trackUrl ? `Follow me live: ${trackUrl}` : null,
    `Please call me now. If I don't answer, call ${SERVICES[situation.service].name}.`,
  ].filter(Boolean).join("\n");
}
