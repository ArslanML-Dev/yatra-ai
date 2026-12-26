// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { UsageEvent, UsageKind } from "./events";

/**
 * The browser's side of the daily totals. Events wait here and go out
 * together, so a visit costs a few small requests. Nothing that identifies
 * the browser is sent. People who ask not to be tracked are not counted, and
 * neither are automated browsers.
 */
const FLUSH_MS = 15_000;
const MAX_BATCH = 20;
const DAY_KEY = "yatra-counted-day";
/** Random, in memory only: a new one each time the page loads. */
let tab = "";
const waiting: UsageEvent[] = [];
let timer: ReturnType<typeof setTimeout> | undefined;

function optedOut(): boolean {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  return nav.webdriver || nav.doNotTrack === "1" || nav.globalPrivacyControl === true;
}

export function flushUsage(): void {
  clearTimeout(timer);
  timer = undefined;
  if (waiting.length === 0) return;
  tab ||= crypto.randomUUID();
  const events = waiting.splice(0, MAX_BATCH);
  void fetch("/api/count", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ events, tab }),
    keepalive: true,
  }).catch(() => {});
}

export function count(kind: UsageKind, label: string): void {
  if (typeof window === "undefined" || optedOut()) return;
  waiting.push({ kind, label });
  if (waiting.length >= MAX_BATCH) flushUsage();
  else timer ??= setTimeout(flushUsage, FLUSH_MS);
}

/** Counts this browser once a day. Only the date is remembered, on the device. */
export function countVisit(): void {
  if (optedOut()) return;
  try {
    const today = new Date().toLocaleDateString("en-CA");
    const last = localStorage.getItem(DAY_KEY);
    if (last === today) return;
    localStorage.setItem(DAY_KEY, today);
    count("visit", last ? "returning" : "first");
  } catch {
    // Storage blocked: better to miss this visit than to count it on every page.
  }
}
