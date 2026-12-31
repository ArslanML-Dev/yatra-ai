// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { timingSafeEqual } from "node:crypto";
import { env } from "@/config/env";
import { api } from "@/lib/server/api";
import { runDaily } from "@/lib/jobs/daily";

export const maxDuration = 60;

/** Vercel calls this at 9 every morning in India (vercel.json) with CRON_SECRET. */
export const GET = api("cron/daily", async (request: Request) => {
  const ours = Buffer.from(`Bearer ${env.CRON_SECRET ?? ""}`);
  const theirs = Buffer.from(request.headers.get("authorization") ?? "");
  if (!env.CRON_SECRET || ours.length !== theirs.length || !timingSafeEqual(ours, theirs)) return new Response(null, { status: 401 });
  return Response.json(await runDaily(), { headers: { "Cache-Control": "no-store" } });
});
