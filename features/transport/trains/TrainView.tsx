"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { getJson } from "@/lib/net/get-json";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { routeText, type RailIndex } from "./data";
import { parseRoute, type RouteStop } from "./journey";
import { delayText, type Coach, type LiveAnswer, type LiveStop, type LiveTrain } from "./live";
import { OnBoardPanel } from "./OnBoardPanel";

const NTES = "https://enquiry.indianrail.gov.in/mntes/";
const PNR = "https://www.indianrail.gov.in/enquiry/PNR/PnrEnquiry.html";
/** The live source allows few lookups a month, so an open page refreshes itself only a few times. */
const REFRESH_MS = 5 * 60_000;
const MAX_REFRESHES = 6;
const LUCKNOW = new Set(["LKO", "LJN", "LC", "GTNR", "BNZ", "ASH", "DAL", "AMG"]);

const WHY_NOT_LIVE: Record<Exclude<LiveAnswer["state"], "live">, string> = {
  off: "Yatra can't show live delays and platforms yet.",
  limit: "This month's live lookups are used up.",
  unknown: "The live source doesn't know this train number.",
  failed: "Live details aren't loading just now. The stops below still work; please try again in a minute.",
};

const askLive = (no: string): Promise<LiveAnswer> =>
  getJson<LiveAnswer>(`/api/trains?no=${no}`).catch(() => ({ state: "failed" }));

const timeOf = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

/** Scheduled time, with the actual or expected one beside it when it differs. */
function Clock({ label, plan, live, ahead }: { label: string; plan: string | null; live: string | null; ahead: boolean }) {
  if (!plan && !live) return null;
  return (
    <span>
      {label} <span className={live && plan && live !== plan ? "line-through decoration-1" : "font-semibold text-navy-900"}>{plan ?? live}</span>
      {live && plan && live !== plan && <strong className="text-red-700"> {live}{ahead ? " expected" : ""}</strong>}
    </span>
  );
}

function Coaches({ no, stops }: { no: string; stops: LiveStop[] }) {
  const halts = stops.filter((s) => s.halt);
  const [code, setCode] = useState(halts[0]?.code ?? "");
  const [answer, setAnswer] = useState<{ code: string; coaches: Coach[] | null } | null>(null);
  const [busy, setBusy] = useState(false);

  async function show() {
    setBusy(true);
    const body = await getJson<{ state: string; coaches: Coach[] }>(`/api/trains?no=${no}&station=${code}`).catch(() => null);
    setAnswer({ code, coaches: body?.state === "live" && body.coaches.length > 0 ? body.coaches : null });
    setBusy(false);
  }

  return (
    <section aria-labelledby="coaches" className="mt-8">
      <h3 id="coaches" className="text-h4 text-navy-900">Where will my coach stop?</h3>
      <div className="mt-2 flex flex-wrap items-end gap-3">
        <label className="min-w-0 font-semibold text-navy-900">
          I board at
          <select value={code} onChange={(e) => setCode(e.target.value)} className="mt-1 block min-h-12 w-full rounded-lg border-2 border-navy-900 bg-ivory px-3 text-ink">
            {halts.map((s) => (
              <option key={s.code} value={s.code}>{s.name}</option>
            ))}
          </select>
        </label>
        <Button variant="dark" onClick={show} disabled={busy}>{busy ? "Looking…" : "Show coach order"}</Button>
      </div>
      {answer?.code === code &&
        (answer.coaches ? (
          <>
            <ol className="mt-4 flex gap-1 overflow-x-auto pb-2" aria-label="Coaches in order, engine first">
              {answer.coaches.map((c, i) => (
                <li key={i} title={c.name ?? undefined} className="flex min-h-14 min-w-14 shrink-0 flex-col items-center justify-center rounded-md bg-coach px-2 font-bold text-white">
                  {c.code}
                </li>
              ))}
            </ol>
            <p className="text-sm text-ink-soft">The order can change on the day. Check the coach display on the platform.</p>
          </>
        ) : (
          <p role="status" className="mt-3 text-ink-soft">No coach order for this station.</p>
        ))}
    </section>
  );
}

function LiveSummary({ train, onRefresh, busy }: { train: LiveTrain; onRefresh: () => void; busy: boolean }) {
  const late = train.delay ?? 0;
  return (
    <div className="rounded-xl bg-white p-5">
      {train.notices.map((n) => (
        <p key={n} role="alert" className="mb-3 flex gap-2 rounded-lg bg-red-600/10 p-3 font-semibold text-red-700">
          <Icon name="warning" className="mt-0.5 h-5 w-5" /> {n}
        </p>
      ))}
      {train.tracked && train.delay !== null ? (
        <p className={`font-display text-h2 leading-tight ${late > 0 ? "text-red-700" : "text-leaf-600"}`}>{delayText(late)}</p>
      ) : (
        <p className="font-display text-h3 leading-tight text-navy-900">Not running right now</p>
      )}
      {train.tracked && train.atName && <p className="mt-1 text-lg text-ink">Last seen at {train.atName}</p>}
      <p className="mt-2 text-sm text-ink-soft">
        {train.updatedAt && !Number.isNaN(Date.parse(train.updatedAt)) ? `Reported at ${timeOf(train.updatedAt)}. ` : ""}
        From RailRadar, an independent service, not Indian Railways. Times still ahead are its estimates.
      </p>
      <button type="button" onClick={onRefresh} disabled={busy} className="mt-1 min-h-11 font-semibold text-saffron-600 underline underline-offset-4 disabled:opacity-60">
        {busy ? "Checking…" : "Check again"}
      </button>
    </div>
  );
}

interface Row {
  code: string;
  name: string;
  km: number | null;
  live: LiveStop | null;
  passes: string[];
  /** Index in the full line, to compare with where the train is. */
  index: number;
}

function toRows(line: RouteStop[] | null, live: LiveTrain | null): Row[] {
  const all = live
    ? live.stops.map((s) => ({ code: s.code, name: s.name, halt: s.halt, km: null as number | null, live: s as LiveStop | null }))
    : (line ?? []).map((s) => ({ code: s.station.code, name: s.station.name, halt: s.halt, km: s.km as number | null, live: null }));
  const rows: Row[] = [];
  all.forEach((s, index) => {
    if (s.halt || rows.length === 0) rows.push({ code: s.code, name: s.name, km: s.km, live: s.live, passes: [], index });
    else rows[rows.length - 1].passes.push(s.name);
  });
  return rows;
}

export function TrainView({ no, rail }: { no: string; rail: RailIndex }) {
  const listed = rail.trains.find((t) => t.no === no) ?? null;
  const [saved, setSaved] = useState<RouteStop[] | null>(null);
  const [answer, setAnswer] = useState<LiveAnswer | null>(null);
  const [busy, setBusy] = useState(false);
  const [mine, setMine] = useState<number | null>(null);

  // A failed refresh must not wipe details that are already on screen.
  const show = useCallback((next: LiveAnswer) => setAnswer((old) => (next.state !== "live" && old?.state === "live" ? old : next)), []);

  useEffect(() => {
    let gone = false;
    routeText(no)
      .then((t) => !gone && t && setSaved(parseRoute(t, rail.byCode)))
      .catch(() => {});
    void askLive(no).then((a) => !gone && show(a));
    let count = 0;
    const timer = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      if (++count > MAX_REFRESHES) clearInterval(timer);
      else void askLive(no).then((a) => !gone && show(a));
    }, REFRESH_MS);
    return () => {
      gone = true;
      clearInterval(timer);
    };
  }, [no, rail, show]);

  function refresh() {
    setBusy(true);
    void askLive(no).then(show).finally(() => setBusy(false));
  }

  const live = answer?.state === "live" ? answer.train : null;
  // The live source's list of stations is today's; ours is the fallback.
  const line = useMemo(() => {
    if (!live) return saved;
    const placed = live.stops.filter((s) => rail.byCode.has(s.code)).map((s) => (s.halt ? `${s.code}*0` : s.code));
    return placed.length > 1 && placed.length >= live.stops.length * 0.8 ? parseRoute(placed.join(","), rail.byCode) : saved;
  }, [live, saved, rail]);
  const rows = useMemo(() => toRows(line, live), [line, live]);

  const reached = mine !== null && line ? line[mine].station.code : live?.tracked ? live.atCode : null;
  const all = live ? live.stops.map((s) => s.code) : (line ?? []).map((s) => s.station.code);
  const reachedAt = reached ? all.indexOf(reached) : -1;
  const name = live?.name ?? listed?.name ?? `Train ${no}`;
  const lucknow = rows.find((r) => LUCKNOW.has(r.code));

  if (answer && !live && !listed) {
    return (
      <div className="rounded-xl bg-white p-5">
        <h2 className="text-h3 text-navy-900">Train {no} isn&rsquo;t in our list</h2>
        <p className="mt-2 text-ink-soft">Newer trains, such as Vande Bharat, are missing from the open data we use. {WHY_NOT_LIVE[answer.state as keyof typeof WHY_NOT_LIVE]}</p>
        <Button className="mt-4" href={NTES}>Look it up on the official site</Button>
      </div>
    );
  }

  return (
    <article aria-labelledby="train-name">
      <p className="text-lg font-semibold text-ink-soft">{no}</p>
      <h2 id="train-name" className="font-display text-h2 leading-tight text-navy-900">{name}</h2>

      <div className="mt-5 grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        {live ? (
          <LiveSummary
            train={live}
            busy={busy}
            onRefresh={refresh}
          />
        ) : (
          <div role="status" className="rounded-xl bg-white p-5">
            {answer ? (
              <>
                <h3 className="text-h4 text-navy-900">Delay and platform</h3>
                <p className="mt-1 text-ink-soft">{WHY_NOT_LIVE[answer.state as keyof typeof WHY_NOT_LIVE]} The railway&rsquo;s own site has both, with today&rsquo;s timings.</p>
                {answer.state === "failed" && (
                  <button type="button" onClick={refresh} disabled={busy} className="mr-6 mt-4 min-h-12 font-semibold text-saffron-600 underline underline-offset-4 disabled:opacity-60">
                    {busy ? "Trying…" : "Try again"}
                  </button>
                )}
                <a href={NTES} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex min-h-12 items-center rounded-lg bg-navy-900 px-5 text-lg font-bold text-ivory">
                  Check on NTES ↗
                </a>
              </>
            ) : (
              <p className="text-ink-soft">Checking for live details…</p>
            )}
          </div>
        )}
        {line && line.length > 1 && <OnBoardPanel key={line.length} stops={line} onPlace={setMine} />}
      </div>

      {live && <Coaches no={no} stops={live.stops} />}

      {lucknow && (
        <aside className="mt-8 rounded-xl bg-board p-5 text-board-ink">
          <h3 className="text-h4">Getting off at {lucknow.name}?</h3>
          <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-lg font-bold underline underline-offset-4">
            <li><Link href="/transport#fares" className="flex min-h-11 items-center">Fair auto and cab prices</Link></li>
            <li><Link href="/hotels" className="flex min-h-11 items-center">Hotels</Link></li>
            <li><Link href="/plan" className="flex min-h-11 items-center">Plan your days</Link></li>
          </ul>
        </aside>
      )}

      <section aria-labelledby="stops" className="mt-8">
        <h3 id="stops" className="text-h3 text-navy-900">Every stop</h3>
        {!live && rows.length > 0 && (
          <p className="mt-1 max-w-2xl text-ink-soft">This list is from 2016 open data, so a stop may have been added or dropped since. We leave the old timings out because many have changed.</p>
        )}
        {rows.length === 0 && <p className="mt-2 text-ink-soft">{answer ? "The list of stops didn't load." : "Loading stops…"}</p>}
        <ol className="mt-4 border-l-[6px] border-navy-900">
          {rows.map((r, i) => {
            const passed = r.index <= reachedAt;
            const here = passed && (i === rows.length - 1 || rows[i + 1].index > reachedAt);
            return (
              <li key={`${r.code}-${i}`} className="relative pb-5 pl-6">
                <span aria-hidden="true" className={`absolute -left-[15px] top-1 h-6 w-6 rounded-full border-[5px] border-navy-900 ${passed ? "bg-board" : "bg-ivory"}`} />
                <p className="flex flex-wrap items-baseline gap-x-3">
                  <span className="text-lg font-semibold text-navy-900">{r.name}</span>
                  <span className="text-sm text-ink-soft">{r.code}</span>
                  {here && <span className="rounded bg-board px-2 text-sm font-bold text-board-ink">Train is here or just past</span>}
                </p>
                {r.live ? (
                  <p className="flex flex-wrap gap-x-4 text-ink-soft">
                    <Clock label="Arrives" plan={r.live.arrival} live={r.live.liveArrival} ahead={!passed} />
                    <Clock label="Leaves" plan={r.live.departure} live={r.live.liveDeparture} ahead={!passed} />
                    {r.live.platform && <span className="font-semibold text-navy-900">Platform {r.live.platform}</span>}
                  </p>
                ) : (
                  r.km !== null && r.km > 0 && <p className="text-ink-soft">about {Math.round(r.km)} km from the start</p>
                )}
                {r.passes.length > 0 && (
                  <details className="text-ink-soft">
                    <summary className="flex min-h-11 cursor-pointer items-center underline underline-offset-4">Then passes {r.passes.length} without stopping</summary>
                    <p>{r.passes.join(", ")}</p>
                  </details>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      <ul className="mt-4 flex flex-wrap gap-x-6 text-saffron-600 underline underline-offset-4">
        <li><a href={NTES} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center">Official running status ↗</a></li>
        <li><a href={PNR} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center">Official PNR status ↗</a></li>
        <li><a href="tel:139" className="flex min-h-11 items-center">Call railway help, 139</a></li>
      </ul>
    </article>
  );
}
