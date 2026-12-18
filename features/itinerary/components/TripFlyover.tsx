// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

"use client";

import { useMemo, useState } from "react";
import type { Itinerary } from "@/types/itinerary";
import type { Place } from "@/types/place";
import { GodsEyeMap, type FlyStop } from "@/features/map/components/GodsEyeMap";

/** The trip from above: pick a day (or all) and fly it, with the AI guide. */
export function TripFlyover({ itinerary, placesById }: { itinerary: Itinerary; placesById: Map<string, Place> }) {
  const [day, setDay] = useState<number | "all">(itinerary.days.length > 1 ? 1 : "all");
  const stops = useMemo<FlyStop[]>(
    () =>
      itinerary.days
        .filter((d) => day === "all" || d.dayNumber === day)
        .flatMap((d) =>
          d.slots.flatMap((s) => {
            const p = placesById.get(s.placeId);
            return p ? [{ id: `${d.dayNumber}-${s.placeId}`, name: p.name, lat: p.coordinates.lat, lng: p.coordinates.lng, tag: `Day ${d.dayNumber}`, note: p.whyVisit, placeId: p.id }] : [];
          }),
        ),
    [itinerary, placesById, day],
  );
  if (stops.length === 0) return null;
  const options: (number | "all")[] = itinerary.days.length > 1 ? [...itinerary.days.map((d) => d.dayNumber), "all"] : ["all"];

  return (
    <section aria-labelledby="flyover-title">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-saffron-600">Upar se dekhiye</p>
          <h2 id="flyover-title" className="font-display text-2xl text-navy-900">Fly over your trip</h2>
        </div>
        {options.length > 1 && (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Which day to fly">
            {options.map((o) => (
              <button
                key={String(o)}
                type="button"
                aria-pressed={day === o}
                onClick={() => setDay(o)}
                className={`rounded-full px-3 py-1.5 text-sm font-semibold transition ${day === o ? "bg-navy-900 text-ivory" : "bg-sandstone-100 text-navy-900 hover:bg-sandstone-200"}`}
              >
                {o === "all" ? "Whole trip" : `Day ${o}`}
              </button>
            ))}
          </div>
        )}
      </div>
      <GodsEyeMap key={String(day)} stops={stops} narration className="mt-4 h-[24rem] md:h-[30rem]" />
      <p className="mt-2 text-xs text-ink-soft">Map © OpenStreetMap contributors, tiles by OpenFreeMap. Turn on the AI guide to hear each stop&rsquo;s story.</p>
    </section>
  );
}
