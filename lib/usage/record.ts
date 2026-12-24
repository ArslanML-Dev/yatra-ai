// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import "server-only";
import { env } from "@/config/env";
import { rpc } from "@/lib/db/preferences-db";
import type { UsageEvent, UsageKind } from "./events";

/** Adds to today's totals (count_usage in supabase/migrations). Never throws and never holds a request up for long. */
export async function recordUsage(events: UsageEvent[]): Promise<void> {
  if (!env.IS_LIVE || events.length === 0) return;
  await rpc("count_usage", { p_events: events.map(({ kind, label }) => ({ kind, label })) }, 600).catch(() => {});
}

export function countUsage(kind: UsageKind, label: string): Promise<void> {
  return recordUsage([{ kind, label }]);
}
