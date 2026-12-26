// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { env } from "@/config/env";
import type { UsageEvent } from "./events";

/**
 * Sends the same fixed-list counts to PostHog. It goes through our server, so
 * no PostHog script, cookie or recording ever runs in the browser and it never
 * sees an address. `tab` is a random id that lives until the page is closed:
 * enough to see which pages follow each other in one visit, and nothing more.
 * Anything about SOS stays out.
 */
const HOST = process.env.POSTHOG_HOST || "https://eu.i.posthog.com";
// Public by design: it can only add events.
const KEY = process.env.POSTHOG_KEY || "phc_vvKYAQdo5yygWYNp39a84QG3R2XJFw4R6pnc3WbvojAH";
const SITE = "https://yatra-ai-xi.vercel.app";
const NAME: Record<UsageEvent["kind"], string> = { page: "$pageview", visit: "visit", place: "place opened", search: "search opened", ai: "ai", error: "error", speed: "speed" };

export function toPostHog(events: UsageEvent[], tab: string): object[] {
  return events
    .filter((e) => !/\bsos\b/.test(e.label))
    .map((e) => ({
      event: NAME[e.kind],
      distinct_id: tab,
      properties: {
        app: "yatra",
        label: e.label,
        ...(e.kind === "page" ? { $current_url: `${SITE}/${e.label === "home" ? "" : e.label}`, $pathname: `/${e.label === "home" ? "" : e.label}` } : {}),
        $process_person_profile: false,
        $geoip_disable: true,
      },
    }));
}

export async function sendToPostHog(events: UsageEvent[], tab: string): Promise<void> {
  const batch = toPostHog(events, tab);
  if (!env.IS_LIVE || batch.length === 0) return;
  await fetch(`${HOST}/batch/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ api_key: KEY, batch }),
    signal: AbortSignal.timeout(3000),
  }).catch(() => {});
}
