// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import "server-only";
import { after } from "next/server";
import { recordUsage } from "@/lib/usage/record";

/** Upper edges in milliseconds. Fixed steps, so a day's timings add up in one small table. */
export const SPEED_STEPS = [50, 100, 200, 400, 800, 1600, 3200, 6400, 12800] as const;
const FLUSH_AT = 20;
const FLUSH_AFTER_MS = 60_000;

let waiting: string[] = [];
let since = 0;

export const speedLabel = (route: string, ms: number): string => `${route} ${SPEED_STEPS.find((s) => ms <= s) ?? "more"}`;

/** Timings are saved in groups, after the answer has gone out. */
function noteSpeed(label: string): void {
  if (waiting.length === 0) since = Date.now();
  waiting.push(label);
  if (waiting.length < FLUSH_AT && Date.now() - since < FLUSH_AFTER_MS) return;
  const events = waiting.map((l) => ({ kind: "speed" as const, label: l }));
  waiting = [];
  try {
    after(() => recordUsage(events));
  } catch {
    // Outside a Next request, as in tests: nothing to save.
  }
}

/**
 * Wraps an API route: gives the request an id, times it, writes one JSON log
 * line and turns a crash into a plain 500. The log holds the route, method,
 * status and time, never an address, a query or anything a traveller typed.
 */
export function api(route: string, handler: (request: Request) => Response | Promise<Response>) {
  return async (request: Request): Promise<Response> => {
    const id = crypto.randomUUID();
    const start = performance.now();
    let res: Response;
    let failure: string | undefined;
    try {
      res = await handler(request);
    } catch (error) {
      failure = error instanceof Error ? error.name : "unknown";
      res = Response.json({ error: "Something went wrong on our side. Please try again.", id }, { status: 500, headers: { "Cache-Control": "no-store" } });
    }
    const ms = Math.round(performance.now() - start);
    const line = JSON.stringify({ at: "api", id, route, method: request.method, status: res.status, ms, ...(failure ? { failure } : {}) });
    if (res.status >= 500) console.error(line);
    else console.log(line);
    noteSpeed(speedLabel(route, ms));
    res.headers.set("X-Request-Id", id);
    res.headers.set("Server-Timing", `app;dur=${ms}`);
    return res;
  };
}
