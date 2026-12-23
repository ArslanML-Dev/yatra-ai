"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Icon } from "@/components/ui/Icon";
import { Button } from "@/components/ui/Button";
import { createLocalStore } from "@/lib/utils/local-store";
import { SuggestBox } from "@/features/transport/components/SuggestBox";
import { boardRows, railIndex, type RailIndex } from "./data";
import { sameCity, suggest, trainsBetween, type Between, type Station, type TrainName } from "./journey";
import { TrainView } from "./TrainView";

/** Trains opened lately, newest first: one tap from the platform. */
const recentStore = createLocalStore<string[]>("yatra-recent-trains", (raw) => (Array.isArray(raw) ? raw.filter((n) => typeof n === "string" && /^\d{5}$/.test(n)).slice(0, 5) : []), []);

/* The open train lives after the # so the saved copy of this page can open any train offline. */
const onHash = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};
const hashTrain = () => /^#(\d{5})$/.exec(location.hash)?.[1] ?? "";

function openTrain(no: string) {
  recentStore.set([no, ...recentStore.get().filter((n) => n !== no)].slice(0, 5));
  location.hash = no;
}

const hours = (min: number) => {
  const half = Math.max(1, Math.round(min / 30)) / 2;
  return `about ${half} ${half <= 1 ? "hour" : "hours"}`;
};

function Results({ rail, found, from, to }: { rail: RailIndex; found: Between[]; from: Station; to: Station }) {
  const names = new Map(rail.trains.map((t) => [t.no, t.name]));
  const top = useRef<HTMLElement>(null);
  // On a phone the results start below the fold.
  useEffect(() => {
    // Braces matter: newer browsers return a promise here, which React would take for a clean-up function.
    top.current?.scrollIntoView({ block: "start" });
  }, [found]);
  return (
    <section ref={top} aria-labelledby="results" className="mt-8 scroll-mt-20">
      <h2 id="results" className="text-h3 text-navy-900">
        {found.length === 0 ? "No direct train found" : `${found.length} ${found.length === 1 ? "train" : "trains"}`}, {from.name} to {to.name}
      </h2>
      <p className="mt-1 max-w-2xl text-ink-soft">
        {found.length === 0
          ? "Try a bigger station nearby. Newer trains are missing from the open data we use, so check the official site too."
          : "From 2016 open data: most of these still run, but check the day and time before you leave. Newer trains, such as Vande Bharat, are missing."}
      </p>
      <ul className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        {found.map((t) => (
          <li key={t.no}>
            <a href={`#${t.no}`} onClick={() => openTrain(t.no)} className="group block h-full rounded-xl border-l-[10px] border-board bg-white p-4 hover:bg-board hover:text-board-ink">
              <span className="block text-lg font-semibold text-navy-900 group-hover:text-board-ink">
                {t.no} {names.get(t.no)}
              </span>
              <span className="block text-ink-soft group-hover:text-board-ink">
                {t.board.name} to {t.leave.name}. Usually leaves {t.part === "night" ? "at night" : `in the ${t.part}`}, takes {hours(t.minutes)}.
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function TrainsClient() {
  const [rail, setRail] = useState<RailIndex | null>(null);
  const [failed, setFailed] = useState(false);
  const [trainText, setTrainText] = useState("");
  const [from, setFrom] = useState<{ text: string; station: Station | null }>({ text: "", station: null });
  const [to, setTo] = useState<{ text: string; station: Station | null }>({ text: "", station: null });
  const [result, setResult] = useState<{ found: Between[]; from: Station; to: Station } | null>(null);
  const [note, setNote] = useState("");
  const no = useSyncExternalStore(onHash, hashTrain, () => "");
  const recent = useSyncExternalStore(recentStore.subscribe, recentStore.get, recentStore.getServer);

  useEffect(() => {
    railIndex().then(setRail, () => setFailed(true));
  }, []);

  const findStation = (text: string) => (rail ? suggest(text, rail.stations, (s) => s.code, (s) => s.name) : []);
  const findTrain = (text: string): TrainName[] => {
    if (!rail) return [];
    const hits = suggest(text, rail.trains, (t) => t.no, (t) => t.name);
    const typed = text.trim();
    // A number we don't list may still be known to the live source.
    return /^\d{5}$/.test(typed) && !hits.some((t) => t.no === typed) ? [{ no: typed, name: "Look up this number", from: "", to: "" }] : hits;
  };

  async function search() {
    const a = from.station ?? findStation(from.text)[0];
    const b = to.station ?? findStation(to.text)[0];
    if (!rail || !a || !b || a.code === b.code) {
      setNote("Choose two different stations from the list.");
      return;
    }
    setFrom({ text: a.name, station: a });
    setTo({ text: b.name, station: b });
    setNote("Looking…");
    const rows = (list: Station[]) => Promise.all(list.map(async (station) => ({ station, rows: await boardRows(station.code) })));
    try {
      const [start, end] = await Promise.all([rows(sameCity(a, rail.stations)), rows(sameCity(b, rail.stations))]);
      setResult({ found: trainsBetween(start, end), from: a, to: b });
      setNote("");
    } catch {
      setNote("The train list didn't load. Check your connection and try again.");
    }
  }

  return (
    <div className="mt-8">
      {no ? (
        <a href="#search" className="inline-flex min-h-11 items-center font-semibold text-saffron-600 underline underline-offset-4">Search for another train</a>
      ) : (
      <div className="grid grid-cols-1 gap-6 rounded-xl bg-white p-5">
        <SuggestBox
          label="Train number or name"
          placeholder="12004 or Shatabdi"
          value={trainText}
          onText={setTrainText}
          find={findTrain}
          onPick={(t) => {
            setTrainText(t.no);
            openTrain(t.no);
          }}
          keyOf={(t) => t.no}
          titleOf={(t) => `${t.no} ${t.name}`}
        />
        <form
          className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[1fr_auto_1fr_auto] border-t-2 border-sandstone-200 pt-5"
          onSubmit={(e) => {
            e.preventDefault();
            void search();
          }}
        >
          <SuggestBox label="From" placeholder="New Delhi" value={from.text} onText={(text) => setFrom({ text, station: null })} find={findStation} onPick={(s) => setFrom({ text: s.name, station: s })} keyOf={(s) => s.code} titleOf={(s) => s.name} noteOf={(s) => s.code} />
          <button
            type="button"
            aria-label="Swap the two stations"
            onClick={() => {
              setFrom(to);
              setTo(from);
            }}
            className="flex h-12 w-12 items-center justify-center rounded-lg text-navy-900 hover:bg-sandstone-100 max-sm:-my-1 max-sm:justify-self-center"
          >
            <Icon name="up" className="h-6 w-6" />
            <Icon name="up" className="-ml-2 h-6 w-6 rotate-180" />
          </button>
          <SuggestBox label="To" placeholder="Lucknow" value={to.text} onText={(text) => setTo({ text, station: null })} find={findStation} onPick={(s) => setTo({ text: s.name, station: s })} keyOf={(s) => s.code} titleOf={(s) => s.name} noteOf={(s) => s.code} />
          <Button type="submit" className="min-h-12">Find trains</Button>
        </form>
        {note && <p role="status" className="text-ink-soft">{note}</p>}
      </div>
      )}

      {!no && recent.length > 0 && rail && (
        <p className="mt-4 flex flex-wrap items-center gap-x-5 text-ink-soft">
          Recent:
          {recent.map((n) => (
            <a key={n} href={`#${n}`} className="flex min-h-11 items-center font-semibold text-saffron-600 underline underline-offset-4">
              {n} {rail.trains.find((t) => t.no === n)?.name}
            </a>
          ))}
        </p>
      )}
      {failed && <p role="alert" className="mt-6 text-red-700">The train list didn&rsquo;t load. Check your connection and reload the page.</p>}

      {no && rail ? <div className="mt-3"><TrainView key={no} no={no} rail={rail} /></div> : result && rail && <Results rail={rail} {...result} />}
    </div>
  );
}
