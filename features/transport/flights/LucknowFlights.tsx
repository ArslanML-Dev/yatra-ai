"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { getJson } from "@/lib/net/get-json";
import { useCallback, useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { haversineDistanceKm } from "@/lib/geo/distance";
import { airlineOf, flightMinutes, parseFlightNo, type Airport, type FlightNo } from "./flight";

/** City -> flights to Lucknow and flights from Lucknow, by radio name (scripts/lucknow-flights.mjs). */
type Direct = Record<string, [to: string[], from: string[]]>;
type Way = "to" | "from";

/** Lucknow airport's own live board. */
export const AIRPORT_BOARD = "https://www.adanione.com/ccsia-lucknow-airport/flight-status";
/** Flight numbers shown for an airline before "more". */
const FEW = 6;

const hours = (min: number) => `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")} min`;
const outside = "font-semibold text-saffron-600 underline underline-offset-4";

/** Which cities fly straight to Lucknow, with which airlines and flight numbers. */
export function LucknowFlights({ airports, onOpen }: { airports: Airport[]; onOpen: (f: FlightNo) => void }) {
  const [direct, setDirect] = useState<Direct | "failed" | null>(null);
  const [way, setWay] = useState<Way>("to");
  const [city, setCity] = useState("DEL");
  const [all, setAll] = useState(false);

  const load = useCallback(() => getJson<Direct>("/flights/lucknow.json?v=1", { timeoutMs: 30_000 }).then(setDirect, () => setDirect("failed")), []);
  useEffect(() => void load(), [load]);

  if (direct === "failed") return (
    <p role="status" className="mt-4 text-ink-soft">
      The flight list didn&rsquo;t load. Check your connection.{" "}
      <button type="button" onClick={load} className={`min-h-11 ${outside}`}>Try again</button>
    </p>
  );
  const home = airports.find((a) => a.iata === "LKO");
  const there = airports.find((a) => a.iata === city);
  if (!direct || !home || !there) return <p role="status" className="mt-4 text-ink-soft">Loading flights…</p>;

  const served = airports.filter((a) => direct[a.iata]).sort((a, b) => a.city.localeCompare(b.city));
  const flights = direct[city][way === "to" ? 0 : 1];
  const airlines = [...new Set(flights.map((f) => airlineOf(f) ?? f.slice(0, 3)))].map((name) => ({ name, list: flights.filter((f) => (airlineOf(f) ?? f.slice(0, 3)) === name) }));
  const km = Math.round(haversineDistanceKm(home.at, there.at));
  const [start, end] = way === "to" ? [there, home] : [home, there];
  const prices = `https://www.google.com/travel/flights?q=${encodeURIComponent(`Flights from ${start.iata} to ${end.iata}`)}`;
  const group = (label: string, list: Airport[]) => (
    <optgroup label={label}>
      {list.map((a) => (
        <option key={a.iata} value={a.iata}>{a.city} ({a.iata})</option>
      ))}
    </optgroup>
  );

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-end gap-3">
        <div role="group" aria-label="Direction" className="flex gap-2">
          {(["to", "from"] as const).map((w) => (
            <button key={w} type="button" aria-pressed={way === w} onClick={() => setWay(w)} className={`min-h-12 whitespace-nowrap rounded-lg px-4 font-semibold ${way === w ? "bg-navy-900 text-ivory" : "border-2 border-navy-900 text-navy-900 hover:bg-sandstone-100"}`}>
              {w === "to" ? "To Lucknow" : "From Lucknow"}
            </button>
          ))}
        </div>
        <label className="min-w-0 basis-64 font-semibold text-navy-900">
          {way === "to" ? "Flying from" : "Flying to"}
          <select
            value={city}
            onChange={(e) => {
              setCity(e.target.value);
              setAll(false);
            }}
            className="mt-1 block min-h-12 w-full rounded-lg border-2 border-navy-900 bg-white px-3 text-lg text-ink"
          >
            {group("India", served.filter((a) => a.country === "IN"))}
            {group("Other countries", served.filter((a) => a.country !== "IN"))}
          </select>
        </label>
      </div>

      <div className="mt-5 rounded-xl bg-white p-5">
        <h3 className="text-h4 text-navy-900">{start.city} to {end.city}, direct</h3>
        <p className="mt-1 text-ink-soft">{km.toLocaleString("en-IN")} km, about {hours(flightMinutes(km))} in the air (our estimate)</p>
        <dl className="mt-4 divide-y divide-sandstone-200">
          {airlines.map(({ name, list }) => (
            <div key={name} className="flex flex-col gap-1 py-3 sm:flex-row sm:gap-6">
              <dt className="w-44 shrink-0 font-semibold text-navy-900 sm:pt-2.5">{name}</dt>
              <dd className="flex flex-wrap gap-x-5">
                {(all ? list : list.slice(0, FEW)).map((f) => {
                  const no = parseFlightNo(f);
                  return (
                    no && (
                      <button key={f} type="button" onClick={() => onOpen(no)} className="min-h-11 text-ink underline decoration-sandstone-300 underline-offset-4 hover:decoration-saffron-600">
                        {no.iata} {no.number}
                      </button>
                    )
                  );
                })}
              </dd>
            </div>
          ))}
        </dl>
        {!all && airlines.some((a) => a.list.length > FEW) && (
          <button type="button" onClick={() => setAll(true)} className="min-h-11 font-semibold text-navy-900 underline underline-offset-4">Show all {flights.length} flight numbers</button>
        )}
        <p className="mt-2 max-w-2xl text-ink-soft">Flight numbers from open route records, not today&rsquo;s timetable. Airlines change them, and some fly only on certain days. Tap one to see where it is now.</p>
        <p className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
          <a href={prices} target="_blank" rel="noopener noreferrer" className={`${outside} flex min-h-11 items-center gap-2`}><Icon name="card" /> Times and prices on Google Flights ↗</a>
          <a href={AIRPORT_BOARD} target="_blank" rel="noopener noreferrer" className={`${outside} flex min-h-11 items-center gap-2`}><Icon name="plane" /> Today&rsquo;s gates and delays, from the airport ↗</a>
        </p>
      </div>
    </div>
  );
}
