"use client";

import { useMemo, useState } from "react";
import { fareRanges, roadKm } from "../lib/fare";

interface Spot {
  id: string;
  name: string;
  coordinates: { lat: number; lng: number };
}

/** Pick two places, see what a fair ride costs, and spot an overcharge. */
export function FareEstimator({ spots }: { spots: Spot[] }) {
  const [from, setFrom] = useState(spots[0]?.id ?? "");
  const [to, setTo] = useState(spots[1]?.id ?? "");
  const [quote, setQuote] = useState("");

  const km = useMemo(() => {
    const a = spots.find((s) => s.id === from);
    const b = spots.find((s) => s.id === to);
    return a && b && a.id !== b.id ? roadKm(a.coordinates, b.coordinates) : null;
  }, [from, to, spots]);
  const ranges = km ? fareRanges(km) : [];
  const quoted = Number(quote);
  const maxFair = ranges.length ? Math.max(...ranges.filter((r) => r.mode.startsWith("Auto") || r.mode.startsWith("App")).map((r) => r.high)) : 0;

  const select = "min-h-12 w-full rounded-xl border border-sandstone-300 bg-ivory px-3 text-ink outline-none focus:border-saffron-500";
  return (
    <div className="rounded-2xl border border-sandstone-200 bg-white p-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm font-semibold text-ink">
          From
          <select value={from} onChange={(e) => setFrom(e.target.value)} className={select}>
            {spots.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold text-ink">
          To
          <select value={to} onChange={(e) => setTo(e.target.value)} className={select}>
            {spots.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </label>
      </div>
      {km ? (
        <>
          <p className="mt-4 text-sm text-ink-soft">About <strong className="text-ink">{km.toFixed(1)} km</strong> by road.</p>
          <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {ranges.map((r) => (
              <li key={r.mode} className="rounded-xl bg-sandstone-100 px-4 py-3">
                <p className="font-semibold text-navy-900">{r.mode}</p>
                <p className="font-display text-2xl text-saffron-600">₹{r.low}–{r.high}</p>
                <p className="text-sm text-ink-soft">{r.note}</p>
              </li>
            ))}
          </ul>
          <label className="mt-4 flex flex-col gap-1 text-sm font-semibold text-ink">
            Driver asked for (₹)
            <input value={quote} onChange={(e) => setQuote(e.target.value.replace(/\D/g, "").slice(0, 5))} inputMode="numeric" placeholder="e.g. 300" className={select} />
          </label>
          {quoted > 0 && (
            <p role="status" className={`mt-2 rounded-xl p-3 text-sm font-semibold ${quoted > maxFair * 1.25 ? "bg-red-600/10 text-red-700" : "bg-leaf-600/10 text-leaf-600"}`}>
              {quoted > maxFair * 1.25
                ? `That's high. A fair price is up to about ₹${maxFair}. Politely say "₹${maxFair} theek hai?" or book an app cab to compare.`
                : "That's a fair price for this ride."}
            </p>
          )}
        </>
      ) : (
        <p className="mt-4 text-sm text-ink-soft">Choose two different places.</p>
      )}
      <p className="mt-3 text-xs text-ink-soft">Typical 2026 prices estimated by Yatranama, not an official tariff. Night rides (after 11 pm) can cost up to 25% more.</p>
    </div>
  );
}
