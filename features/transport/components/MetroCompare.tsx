"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { useId, useState } from "react";
import { LUCKNOW_METRO_RED_LINE } from "@/lib/data/metro-stations.lucknow";
import { compareRide, nearestStationIndex } from "../lib/metro-fare";
import { Icon } from "@/components/ui/Icon";
import type { IconName } from "@/components/ui/icon-paths";

const byName = (name: string) => Math.max(0, LUCKNOW_METRO_RED_LINE.findIndex((s) => s.name === name));

/**
 * Pick any two metro stations and see metro vs auto vs cab side by side:
 * fare and time. Metro fares are estimates (₹10-₹60 slabs), road prices
 * come from the same fair-fare ranges as the rest of the app.
 */
export function MetroCompare() {
  const id = useId();
  const [from, setFrom] = useState(byName("Charbagh Railway Station"));
  const [to, setTo] = useState(byName("Hazratganj"));
  const [peak, setPeak] = useState(true);
  const [locating, setLocating] = useState(false);
  const same = from === to;
  const r = same ? null : compareRide(from, to, peak);

  function nearMe() {
    if (!("geolocation" in navigator)) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setFrom(nearestStationIndex({ lat: p.coords.latitude, lng: p.coords.longitude }).index);
        setLocating(false);
      },
      () => setLocating(false),
      { timeout: 10000, maximumAge: 60000 },
    );
  }

  const select = "min-h-12 w-full rounded-xl border border-sandstone-300 bg-ivory px-3 text-ink outline-none focus:border-saffron-500";
  const cheapest = r ? Math.min(r.metro.fare, r.road.auto[0], r.road.cab[0]) : 0;
  const fastest = r ? Math.min(r.metro.minutes, r.road.minutes) : 0;

  const card = (icon: IconName, label: string, price: string, minutes: number, low: number, note: string) => (
    <div className={`flex flex-col gap-1 rounded-2xl border-2 p-4 ${low === cheapest ? "border-leaf-600 bg-leaf-600/5" : "border-sandstone-200 bg-white"}`}>
      <p className="flex items-center gap-2 font-display text-lg text-navy-900">
        <Icon name={icon} className="h-6 w-6" /> {label}
      </p>
      <p className="font-display text-2xl text-navy-900">{price}</p>
      <p className="text-sm text-ink">
        ~{minutes} min {minutes === fastest && <span className="font-bold text-leaf-600">· fastest</span>}
        {low === cheapest && <span className="font-bold text-leaf-600"> · cheapest</span>}
      </p>
      <p className="text-xs text-ink-soft">{note}</p>
    </div>
  );

  return (
    <section aria-labelledby={`${id}-h`} className="rounded-2xl border border-sandstone-200 bg-white p-5 shadow-soft">
      <h2 id={`${id}-h`} className="font-display text-h3 text-navy-900">Metro, auto or cab?</h2>
      <p className="mt-1 text-ink-soft">Pick where you get on and off. We compare fare and time.</p>
      <div className="mt-4 grid grid-cols-1 items-end gap-3 sm:grid-cols-[1fr_auto_1fr]">
        <label className="flex flex-col gap-1 text-sm font-semibold text-ink">
          From
          <select value={from} onChange={(e) => setFrom(Number(e.target.value))} className={select}>
            {LUCKNOW_METRO_RED_LINE.map((s, i) => (
              <option key={s.osmNodeId} value={i}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={() => {
            setFrom(to);
            setTo(from);
          }}
          aria-label="Swap from and to"
          className="min-h-12 rounded-xl border border-sandstone-300 px-4 font-bold text-navy-900 hover:bg-sandstone-100"
        >
          ⇄
        </button>
        <label className="flex flex-col gap-1 text-sm font-semibold text-ink">
          To
          <select value={to} onChange={(e) => setTo(Number(e.target.value))} className={select}>
            {LUCKNOW_METRO_RED_LINE.map((s, i) => (
              <option key={s.osmNodeId} value={i}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="mt-3 flex flex-wrap gap-3 text-sm">
        <button type="button" onClick={nearMe} className="min-h-11 font-semibold text-saffron-600 underline-offset-2 hover:underline">
          {locating ? "Finding your nearest station…" : "Start from the station nearest me"}
        </button>
        <label className="flex min-h-11 items-center gap-2 text-ink">
          <input type="checkbox" className="h-5 w-5" checked={peak} onChange={(e) => setPeak(e.target.checked)} /> Rush hour traffic
        </label>
      </div>

      {same && <p className="mt-5 text-ink-soft">Pick two different stations.</p>}
      {r && (
        <>
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {card("metro", "Metro", `₹${r.metro.fare}`, r.metro.minutes, r.metro.fare, `${r.stops} stop${r.stops === 1 ? "" : "s"}, no traffic`)}
            {card("auto", "Auto", `₹${r.road.auto[0]}–${r.road.auto[1]}`, r.road.minutes, r.road.auto[0], `${r.road.km} km by road, agree the fare first`)}
            {card("car", "App cab", `₹${r.road.cab[0]}–${r.road.cab[1]}`, r.road.minutes, r.road.cab[0], "Uber / Ola / Rapido quote, door to door")}
          </div>
          <p className="mt-3 text-xs text-ink-soft">
            Estimates. Metro fares are ₹10–₹60 by distance; confirm at the ticket counter. Road times change with traffic; the metro doesn&rsquo;t.
            Add the walk or ride to and from the stations.
          </p>
        </>
      )}
    </section>
  );
}
