// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

/**
 * Planner eval: runs the 20 requests in eval/requests.ts through the same
 * path as POST /api/ai/plan (Gemini first, rule engine as fallback) and
 * checks each result.
 *
 *   node --env-file=.env.local --import ./tests/setup.mjs eval/run-eval.ts real
 *   node --import ./tests/setup.mjs eval/run-eval.ts fake    # local fake Gemini
 *   node --import ./tests/setup.mjs eval/run-eval.ts nokey   # no key: fallback only
 *
 * Writes eval/results/<mode>.json and prints a markdown table. Never prints keys.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { EVAL_REQUESTS } from "./requests";

type Mode = "real" | "fake" | "nokey";
const mode = process.argv[2] as Mode;
if (!["real", "fake", "nokey"].includes(mode)) {
  console.error("usage: run-eval.ts <real|fake|nokey>");
  process.exit(2);
}

// config/env reads process.env at import time, so set it before importing the app.
let closeFake: (() => Promise<unknown>) | null = null;
if (mode === "nokey") delete process.env.GEMINI_API_KEY;
if (mode === "fake") {
  const { startFakeGemini } = await import("./fake-gemini.mjs");
  const fake = await startFakeGemini();
  process.env.GEMINI_API_KEY = "fake-key";
  process.env.GEMINI_BASE_URL = fake.baseUrl;
  closeFake = fake.close;
}
if (mode === "real" && !process.env.GEMINI_API_KEY) {
  console.error("real mode needs GEMINI_API_KEY (use --env-file=.env.local)");
  process.exit(2);
}

const { getPlaceProvider } = await import("@/lib/providers/provider-registry");
const { ruleBasedAIProvider } = await import("@/lib/providers/rule-based-ai-provider");
const { planTripWithGemini, planSchema } = await import("@/lib/ai/plan-trip");
const { matchesSchema } = await import("@/lib/ai/gemini");

// Free-tier Flash-Lite allows a limited number of requests per minute; space them out.
const GAP_MS = mode === "real" ? 4500 : 0;

// Watch the Gemini call: model, HTTP status and the raw reply text.
let call: { model: string; status: number; text: string | null } | null = null;
const realFetch = globalThis.fetch;
globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(input);
  const model = url.match(/\/models\/([^:]+):generateContent/)?.[1];
  if (!model) return realFetch(input, init);
  call = { model, status: 0, text: null };
  const res = await realFetch(input, init);
  call.status = res.status;
  const body = (await res.clone().json().catch(() => null)) as { candidates?: { content?: { parts?: { text?: string }[] } }[] } | null;
  call.text = body?.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? null;
  return res;
}) as typeof fetch;

// Keep the app's own warnings (e.g. "Gemini unavailable: timeout") as the failure reason.
let lastWarn = "";
console.warn = (...args: unknown[]) => {
  lastWarn = args.map(String).join(" ");
};

const places = await getPlaceProvider("lucknow").getAllPlaces("lucknow");
const known = new Set(places.map((p) => p.id));
const looseSchema = planSchema();

interface Row {
  id: string;
  lang: string;
  model: string;
  ms: number;
  httpStatus: number | null;
  validJson: boolean | null;
  rawIds: number;
  unknownIds: string[];
  source: string;
  finalIdsReal: boolean;
  duplicates: number;
  days: number;
  daysOk: boolean;
  emptyDays: number;
  budget: number | null;
  budgetOk: boolean;
  namedOk: boolean;
  note: string;
}
const rows: Row[] = [];
for (const [i, r] of EVAL_REQUESTS.entries()) {
  if (i > 0 && GAP_MS) await new Promise((res) => setTimeout(res, GAP_MS));
  call = null;
  lastWarn = "";
  const t0 = performance.now();
  const ai = await planTripWithGemini(r.text, places, `eval-${r.id}`);
  const plan = ai ?? (await ruleBasedAIProvider.planTrip(r.text, places));
  const ms = Math.round(performance.now() - t0);

  const c = call as { model: string; status: number; text: string | null } | null;
  let parsed: { days?: { slots?: { placeId?: string }[] }[] } | null = null;
  try {
    parsed = c?.text ? JSON.parse(c.text) : null;
  } catch {
    parsed = null;
  }
  const validJson = c ? (parsed !== null && matchesSchema(parsed, looseSchema)) : null;
  const rawIds = parsed?.days?.flatMap((d) => d.slots?.map((s) => s.placeId ?? "") ?? []) ?? [];
  const unknownIds = rawIds.filter((id) => !known.has(id));
  const finalIds = plan.itinerary.days.flatMap((d) => d.slots.map((s) => s.placeId));

  const source = ai?.itinerary.plannedBy === "gemini" ? "gemini" : ai ? "rules (AI days rejected)" : "rules (fallback)";
  const budget = plan.preferences.budget?.amount ?? null;
  rows.push({
    id: r.id,
    lang: r.lang,
    model: c?.model ?? "none",
    ms,
    httpStatus: c?.status ?? null,
    validJson,
    rawIds: rawIds.length,
    unknownIds,
    source,
    finalIdsReal: finalIds.every((id) => known.has(id)),
    duplicates: finalIds.length - new Set(finalIds).size,
    days: plan.itinerary.days.length,
    daysOk: plan.itinerary.days.length === r.expectDays,
    emptyDays: plan.itinerary.days.filter((d) => d.slots.length === 0).length,
    budget,
    budgetOk: budget === r.expectBudgetInr,
    namedOk: r.mustInclude.every((id) => finalIds.includes(id)),
    note: source === "gemini" ? "" : lastWarn.replace(/^\[[^\]]+\]\s*/, ""),
  });
}
await closeFake?.();

const n = rows.length;
const count = (f: (r: Row) => boolean) => rows.filter(f).length;
const called = rows.filter((r) => r.validJson !== null);
const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : 0);
const sorted = rows.map((r) => r.ms).sort((a, b) => a - b);
const summary = {
  requests: n,
  plannedByGemini: count((r) => r.source === "gemini"),
  validJson: `${called.filter((r) => r.validJson).length}/${called.length}`,
  aiIdsAllReal: `${called.filter((r) => r.validJson && r.unknownIds.length === 0).length}/${called.filter((r) => r.validJson).length}`,
  finalIdsAllReal: `${count((r) => r.finalIdsReal && r.duplicates === 0)}/${n}`,
  daysOk: `${count((r) => r.daysOk)}/${n}`,
  budgetOk: `${count((r) => r.budgetOk)}/${n}`,
  namedPlacesOk: `${count((r) => r.namedOk)}/${n}`,
  everyRequestGotAPlan: count((r) => r.days > 0 && r.emptyDays === 0) === n,
  avgMs: avg(rows.map((r) => r.ms)),
  p50Ms: sorted[Math.floor(n / 2)],
  maxMs: sorted[n - 1],
};

const model = mode === "nokey" ? "none (no key)" : [...new Set(rows.map((r) => r.model))].join(", ");
mkdirSync(new URL("./results/", import.meta.url), { recursive: true });
writeFileSync(new URL(`./results/${mode}.json`, import.meta.url), JSON.stringify({ mode, model, ranAt: new Date().toISOString(), summary, rows }, null, 2) + "\n");

const yn = (v: boolean | null) => (v === null ? "–" : v ? "✓" : "✗");
console.log(`\n### ${mode} (model: ${model})\n`);
console.log("| id | lang | model | ms | valid JSON | AI IDs real | planned by | days | budget | named | note |");
console.log("|---|---|---|---:|---|---|---|---|---|---|---|");
for (const r of rows) {
  const idsCell = r.validJson ? (r.unknownIds.length ? `✗ ${r.unknownIds.join(", ")}` : `✓ (${r.rawIds})`) : "–";
  console.log(
    `| ${r.id} | ${r.lang} | ${r.model} | ${r.ms} | ${yn(r.validJson)} | ${idsCell} | ${r.source} | ${yn(r.daysOk)} ${r.days} | ${yn(r.budgetOk)} ${r.budget ?? "none"} | ${yn(r.namedOk)} | ${r.note} |`,
  );
}
console.log("\n" + JSON.stringify(summary, null, 2));
