// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

"use client";

import { useState } from "react";
import Link from "next/link";
import { GodsEyeMap, type FlyStop } from "@/features/map/components/GodsEyeMap";
import type { LngLat } from "@/lib/geo/flyover";

export interface TourView {
  station: { name: string; nameHi: string; lat: number; lng: number };
  stops: { id: string; name: string; lat: number; lng: number; legKm: number; whyVisit: string; category: string }[];
  walkKm: number;
  minutes: number;
  fromAirport: number;
  fromCharbagh: number;
  fareAirport: number;
  fareCharbagh: number;
}

const fmtKm = (km: number) => (km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`);
const fmtMin = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60 ? `${m % 60} min` : ""}`.trim());

/** Pick a station walk; the 3D map flies it with the Red Line drawn under it. */
export function MetroToursClient({ tours, line }: { tours: TourView[]; line: LngLat[] }) {
  const [sel, setSel] = useState(0);
  const t = tours[sel];
  const stops: FlyStop[] = [
    { id: "station", name: `${t.station.name} metro`, lat: t.station.lat, lng: t.station.lng, tag: "Get off here", note: "Start and end of the walk." },
    ...t.stops.map((s) => ({ id: s.id, name: s.name, lat: s.lat, lng: s.lng, tag: `${fmtKm(s.legKm)} walk`, note: s.whyVisit, placeId: s.id })),
  ];

  return (
    <div className="grid gap-8 lg:grid-cols-[22rem_1fr]">
      <div className="flex flex-col gap-3" role="tablist" aria-label="Metro tours">
        {tours.map((tour, i) => (
          <button
            key={tour.station.name}
            type="button"
            role="tab"
            aria-selected={i === sel}
            onClick={() => setSel(i)}
            className={`lift rounded-2xl border-2 p-4 text-left transition ${i === sel ? "border-gold-400 bg-navy-950 text-ivory" : "border-sandstone-200 bg-white text-ink"}`}
          >
            <p className="flex items-baseline justify-between gap-2">
              <span className="font-display text-xl">{tour.station.name}</span>
              <span lang="hi" className={`text-sm ${i === sel ? "text-gold-400" : "text-gulabi-500"}`}>{tour.station.nameHi}</span>
            </p>
            <p className={`mt-1 text-sm ${i === sel ? "text-[#f3dfc6]" : "text-ink-soft"}`}>
              {tour.stops.length} stops · {fmtKm(tour.walkKm)} on foot · about {fmtMin(tour.minutes)}
            </p>
          </button>
        ))}
      </div>

      <div>
        <GodsEyeMap key={t.station.name} stops={stops} line={{ coords: line, color: "#d4314a", label: "Red Line" }} narration className="h-[26rem] md:h-[34rem]" />
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl bg-white p-5 ring-1 ring-sandstone-200">
            <h3 className="font-display text-xl text-navy-900">Getting there</h3>
            <ul className="mt-3 space-y-2 text-sm text-ink-soft">
              <li>
                From the airport: <strong className="text-ink">{t.fromAirport} station{t.fromAirport === 1 ? "" : "s"}</strong>, about ₹{t.fareAirport}
              </li>
              <li>
                From Charbagh railway station: <strong className="text-ink">{t.fromCharbagh} station{t.fromCharbagh === 1 ? "" : "s"}</strong>, about ₹{t.fareCharbagh}
              </li>
            </ul>
            <p className="mt-3 text-xs text-ink-soft">Fares from the published ₹10 to ₹60 slab chart. Check at the counter or the UPMRC app.</p>
          </div>
          <div className="rounded-2xl bg-white p-5 ring-1 ring-sandstone-200">
            <h3 className="font-display text-xl text-navy-900">The walk</h3>
            <ol className="mt-3 space-y-2 text-sm">
              {t.stops.map((s, i) => (
                <li key={s.id} className="flex gap-3">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-saffron-600 text-xs font-bold text-white">{i + 1}</span>
                  <span>
                    <Link href={`/place/${s.id}`} className="font-semibold text-navy-900 hover:underline">
                      {s.name}
                    </Link>
                    <span className="text-ink-soft"> · {fmtKm(s.legKm)} from the last point</span>
                  </span>
                </li>
              ))}
            </ol>
            <p className="mt-3 text-xs text-ink-soft">Distances are straight-line; streets add a little.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
