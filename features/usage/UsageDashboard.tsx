"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { useCallback, useEffect, useState } from "react";
import { FeedbackDesk } from "@/features/feedback/FeedbackDesk";
import { FounderDesk } from "./FounderDesk";
import { PicksDesk } from "@/features/picks/components/PicksDesk";
import { readUsageReport, signInToAdmin, signOutOfAdmin, type UsageReport } from "@/features/account/lib/supabase-auth";

const RANGES = [7, 30, 90];
type State = UsageReport | "loading" | "signed-out" | "not-admin" | "down";
type Total = UsageReport["totals"][number];

const number = new Intl.NumberFormat("en-IN");
const sum = (rows: Total[]) => rows.reduce((n, r) => n + r.hits, 0);
/** "bara-imambara" to "Bara imambara". */
const readable = (label: string) => (label.charAt(0).toUpperCase() + label.slice(1)).replaceAll("-", " ");
const dayName = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

/** Every date from the start of the range, so a day without visits shows as zero. */
function everyDay(report: UsageReport): { day: string; hits: number }[] {
  const hits = new Map(report.days.map((d) => [d.day, d.hits]));
  const start = Date.parse(`${report.since}T00:00:00Z`);
  return Array.from({ length: report.range }, (_, i) => {
    const day = new Date(start + i * 86_400_000).toISOString().slice(0, 10);
    return { day, hits: hits.get(day) ?? 0 };
  });
}

function Stat({ label, value, note }: { label: string; value: number; note?: string }) {
  return (
    <div className="rounded-xl border border-sandstone-200 bg-white p-4">
      <dt className="text-sm text-ink-soft">{label}</dt>
      <dd className="mt-1 font-display text-h3 text-navy-900">{number.format(value)}</dd>
      {note && <dd className="text-sm text-ink-soft">{note}</dd>}
    </div>
  );
}

function Ranking({ title, rows, empty }: { title: string; rows: Total[]; empty: string }) {
  const top = rows.slice(0, 12);
  const most = top[0]?.hits ?? 1;
  return (
    <section className="rounded-xl border border-sandstone-200 bg-white p-4 sm:p-5">
      <h2 className="font-display text-h4 text-navy-900">{title}</h2>
      {top.length === 0 ? (
        <p className="mt-2 text-ink-soft">{empty}</p>
      ) : (
        <ul className="mt-3 flex flex-col gap-3">
          {top.map((r) => (
            <li key={r.label}>
              <div className="flex justify-between gap-3 text-ink">
                <span className="min-w-0 break-words">{readable(r.label)}</span>
                <span className="font-semibold tabular-nums">{number.format(r.hits)}</span>
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-sandstone-100" aria-hidden="true">
                <div className="h-full rounded-full bg-navy-900" style={{ width: `${Math.max(2, (r.hits / most) * 100)}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** "ai/plan 800" means one answer from that route took up to 800 ms. Gives the time 95 in 100 answers beat. */
function speeds(rows: Total[]): { route: string; calls: number; p95: number }[] {
  const byRoute = new Map<string, { step: number; hits: number }[]>();
  for (const { label, hits } of rows) {
    const [route, step] = label.split(" ");
    const steps = byRoute.get(route) ?? [];
    steps.push({ step: step === "more" ? Infinity : Number(step), hits });
    byRoute.set(route, steps);
  }
  return [...byRoute]
    .map(([route, steps]) => {
      steps.sort((a, b) => a.step - b.step);
      const calls = steps.reduce((n, s) => n + s.hits, 0);
      let seen = 0;
      const p95 = steps.find((s) => (seen += s.hits) >= calls * 0.95)!.step;
      return { route, calls, p95 };
    })
    .sort((a, b) => b.p95 - a.p95);
}

const seconds = (ms: number) => (ms === Infinity ? "over 13 s" : ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`);

/** The private numbers page. The database decides who may read it (usage_report). */
export function UsageDashboard({ fifty }: { fifty: { id: string; name: string }[] }) {
  const [range, setRange] = useState(7);
  const [state, setState] = useState<State>("loading");
  const load = useCallback(() => readUsageReport(range).then(setState), [range]);
  useEffect(() => {
    void load();
  }, [load]);

  if (typeof state === "string") {
    const text = {
      loading: "Loading the numbers…",
      "signed-out": "Sign in with the owner's Google account to see how Yatranama is doing.",
      "not-admin": "This Google account can't open the dashboard.",
      down: "The numbers couldn't be loaded. Check your connection and try again.",
    }[state];
    return (
      <div className="mx-auto max-w-md py-12 text-center">
        <h1 className="font-display text-h3 text-navy-900">Dashboard</h1>
        <p className="mt-3 text-ink-soft" role="status">{text}</p>
        {state !== "loading" && (
          <button
            type="button"
            onClick={state === "down" ? () => void load() : signInToAdmin}
            className="mt-6 min-h-12 rounded-xl bg-navy-900 px-6 font-semibold text-ivory"
          >
            {state === "down" ? "Try again" : state === "not-admin" ? "Use another account" : "Continue with Google"}
          </button>
        )}
      </div>
    );
  }

  const of = (kind: string) => state.totals.filter((t) => t.kind === kind);
  const first = sum(of("visit").filter((t) => t.label === "first"));
  const days = everyDay(state);
  const busiest = Math.max(1, ...days.map((d) => d.hits));

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-h3 text-navy-900">Dashboard</h1>
        <button
          type="button"
          onClick={() => {
            signOutOfAdmin();
            setState("signed-out");
          }}
          className="min-h-11 rounded-lg px-3 font-semibold text-ink-soft underline-offset-4 hover:underline"
        >
          Sign out
        </button>
      </div>
      <FounderDesk fifty={fifty} />
      <PicksDesk />
      <FeedbackDesk />
      <div role="group" aria-label="Period" className="mt-4 flex gap-2">
        {RANGES.map((r) => (
          <button
            key={r}
            type="button"
            aria-pressed={r === range}
            onClick={() => setRange(r)}
            className={`min-h-11 rounded-lg border px-4 font-semibold ${r === range ? "border-navy-900 bg-navy-900 text-ivory" : "border-sandstone-300 bg-white text-navy-900"}`}
          >
            {r} days
          </button>
        ))}
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Daily visits" value={sum(of("visit"))} note={`${number.format(first)} for the first time`} />
        <Stat label="Pages opened" value={sum(of("page"))} />
        <Stat label="AI requests" value={sum(of("ai").filter((t) => t.label === "asked"))} />
        <Stat label="Accounts, all time" value={state.accounts} />
      </dl>

      <section className="mt-4 rounded-xl border border-sandstone-200 bg-white p-4 sm:p-5">
        <h2 className="font-display text-h4 text-navy-900">Visits by day</h2>
        <ol className="mt-4 flex h-36 items-end gap-0.5" aria-label="Visits by day">
          {days.map((d) => (
            <li key={d.day} title={`${dayName(d.day)}: ${number.format(d.hits)}`} className="flex h-full flex-1 items-end">
              <span className="sr-only">{`${dayName(d.day)}: ${d.hits}`}</span>
              <span aria-hidden="true" className="w-full rounded-t-sm bg-navy-900" style={{ height: `${(d.hits / busiest) * 100}%`, minHeight: 2 }} />
            </li>
          ))}
        </ol>
        <p className="mt-2 flex justify-between text-sm text-ink-soft" aria-hidden="true">
          <span>{dayName(days[0].day)}</span>
          <span>Busiest day: {number.format(Math.max(...days.map((d) => d.hits)))}</span>
          <span>{dayName(days[days.length - 1].day)}</span>
        </p>
      </section>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Ranking title="Searches opened" rows={of("search")} empty="No searches yet." />
        <Ranking title="Places opened" rows={of("place")} empty="No place pages opened yet." />
        <Ranking title="Sections used" rows={of("page")} empty="No visits yet." />
        <Ranking title="Errors" rows={[...of("error"), ...of("ai").filter((t) => t.label !== "asked").map((t) => ({ ...t, label: "AI over the limit" }))]} empty="No errors. Good." />
      </div>
      <section className="mt-4 rounded-xl border border-sandstone-200 bg-white p-4 sm:p-5">
        <h2 className="font-display text-h4 text-navy-900">How fast the server answers</h2>
        {of("speed").length === 0 ? (
          <p className="mt-2 text-ink-soft">No timings yet.</p>
        ) : (
          <table className="mt-3 w-full text-left text-ink">
            <thead className="text-sm text-ink-soft">
              <tr><th scope="col" className="py-1 font-normal">Request</th><th scope="col" className="text-right font-normal">Times</th><th scope="col" className="text-right font-normal">95 in 100 within</th></tr>
            </thead>
            <tbody>
              {speeds(of("speed")).map((r) => (
                <tr key={r.route} className="border-t border-sandstone-200">
                  <th scope="row" className="py-2 font-normal">{r.route}</th>
                  <td className="text-right tabular-nums">{number.format(r.calls)}</td>
                  <td className="text-right font-semibold tabular-nums">{seconds(r.p95)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      <p className="mt-5 text-sm text-ink-soft">
        A daily visit is one browser on one day, so a person who comes back tomorrow, or uses two devices, counts twice.
        Browsers that ask not to be tracked are left out.
      </p>
    </>
  );
}
