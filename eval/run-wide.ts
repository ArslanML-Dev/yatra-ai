// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

/**
 * The wide check: every request in eval/requests.ts through the rule engine,
 * which is what answers when the free AI is busy. Offline, free, under a minute.
 *
 *   node --import ./tests/setup.mjs eval/run-wide.ts [name]          # writes eval/results/<name>.json, default "wide"
 *   node --import ./tests/setup.mjs eval/run-wide.ts [name] --show   # also prints the tuning half's failures
 *   node --import ./tests/setup.mjs eval/run-wide.ts fresh           # the 40 written after the parser was finished
 */
import { writeFileSync } from "node:fs";
import { tripPlaces } from "@/lib/data";
import { ruleBasedAIProvider } from "@/lib/providers/rule-based-ai-provider";
import { planFaults } from "@/features/itinerary/engine/validate-plan";
import { fitsDietary } from "@/types/user-preferences";
import { FRESH_REQUESTS } from "./more-requests";
import { ALL_REQUESTS, isTuning } from "./requests";

const byId = new Map(tripPlaces.map((p) => [p.id, p]));
const args = process.argv.slice(2);
const name = args.find((a) => !a.startsWith("--")) ?? "wide";
const rows: { id: string; lang: string; half: string; text: string; failed: Record<string, string> }[] = [];
for (const r of name === "fresh" ? FRESH_REQUESTS : ALL_REQUESTS) {
  const { itinerary, preferences } = await ruleBasedAIProvider.planTrip(r.text, tripPlaces);
  const ids = itinerary.days.flatMap((d) => d.slots.map((s) => s.placeId));
  const failed: Record<string, string> = {};
  if (itinerary.days.length !== r.expectDays) failed.days = `wanted ${r.expectDays}, got ${itinerary.days.length}`;
  const budget = preferences.budget?.amount ?? null;
  if (budget !== r.expectBudgetInr) failed.budget = `wanted ${r.expectBudgetInr ?? "none"}, got ${budget ?? "none"}`;
  const missing = r.mustInclude.filter((id) => !ids.includes(id));
  if (missing.length) failed.named = `left out ${missing.join(", ")}`;
  if (r.expectDiet) {
    const wrong = ids.filter((id) => !r.mustInclude.includes(id) && !fitsDietary(byId.get(id)!, r.expectDiet));
    if (preferences.foodPreferences?.dietary !== r.expectDiet) failed.diet = `wanted ${r.expectDiet}, read ${preferences.foodPreferences?.dietary ?? "nothing"}`;
    else if (wrong.length) failed.diet = `sent to ${wrong.join(", ")}`;
  }
  const unwanted = (r.mustAvoid ?? []).filter((id) => ids.includes(id));
  if (unwanted.length) failed.refused = `still has ${unwanted.join(", ")}`;
  if (r.expectGroup && preferences.group !== r.expectGroup) failed.group = `wanted ${r.expectGroup}, got ${preferences.group}`;
  const faults = planFaults(itinerary, tripPlaces);
  if (faults.length) failed.plan = faults.map((f) => `day ${f.day} ${f.fault} ${f.detail}`.trim()).join("; ");
  rows.push({ id: r.id, lang: r.lang, half: isTuning(r.id) ? "tuning" : "held back", text: r.text, failed });
}

writeFileSync(new URL(`./results/${name}.json`, import.meta.url), JSON.stringify({ planner: "rule engine, no AI", ranAt: new Date().toISOString(), rows }, null, 1) + "\n");

const of = (half: string) => rows.filter((r) => r.half === half);
const clean = (rs: typeof rows) => `${rs.filter((r) => !Object.keys(r.failed).length).length}/${rs.length}`;
console.log("all", clean(rows), "tuning", clean(of("tuning")), "held back", clean(of("held back")));
for (const check of ["days", "budget", "named", "diet", "refused", "group", "plan"]) console.log(check, "failed", rows.filter((r) => check in r.failed).length);
if (args.includes("--show")) for (const r of of("tuning")) if (Object.keys(r.failed).length) console.log(r.id, "|", r.text, "|", JSON.stringify(r.failed));
