"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import Link from "next/link";
import { clockLabel, type WayFind } from "@/features/itinerary/trip/on-your-way";
import { findsAt } from "@/lib/data/lucknow-finds";
import { MarketGuide } from "@/features/places/components/MarketGuide";
import { buildDirectionsHref } from "@/lib/geo/directions-url";

const WALK_KMH = 4.5;
const listOf = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0]);

/** A market or snack the day already passes: a hollow dot on the route, open it for more. */
export function WayRow({ find, lineBelow, onAdd }: { find: WayFind; lineBelow: boolean; onAdd: () => void }) {
  const { place, from, kind, walkKm, startHour } = find;
  const minutes = Math.max(1, Math.round((walkKm / WALK_KMH) * 60));
  const action = "inline-flex min-h-11 items-center justify-center rounded-lg px-4 text-base font-semibold";
  const line = kind === "market" ? listOf(findsAt(place.id).map((f) => f.name.replace(/^./, (c) => c.toLowerCase()))) : place.whyVisit;

  return (
    <li className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3 sm:grid-cols-[4rem_2rem_minmax(0,1fr)] sm:gap-x-3">
      <span aria-hidden="true" className="hidden sm:block" />
      <span aria-hidden="true" className="flex flex-col items-center">
        <span className="mt-1.5 h-3 w-3 shrink-0 rounded-full border-2 bg-ivory-dim" style={{ borderColor: kind === "market" ? "var(--route-see)" : "var(--route-eat)" }} />
        {lineBelow && <span className="mt-1 w-[3px] flex-1 rounded-full bg-sandstone-200" />}
      </span>
      <details className="min-w-0 pb-6 text-base">
        <summary className="min-h-11 cursor-pointer leading-snug text-ink-soft">
          <span className="font-semibold text-navy-900">On your way: {place.name}</span>
          <span className="block text-sm">About {minutes} min walk from {from.name}</span>
          <span className="block text-sm">{kind === "market" ? `Look for ${line}` : line}</span>
        </summary>
        <div className="mt-3">
          {place.bestTime && <p className="text-ink-soft">Good to know: {place.bestTime}.</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            {startHour !== null && (
              <button type="button" onClick={onAdd} className={`${action} bg-board text-board-ink hover:bg-saffron-400`}>
                Add at {clockLabel(startHour)}
              </button>
            )}
            <Link href={buildDirectionsHref(place.coordinates, from.coordinates, "walking", place.name, from.name)} className={`${action} border border-sandstone-300 text-navy-900 hover:bg-sandstone-100`}>
              Walk there
            </Link>
            <Link href={`/place/${place.id}`} className={`${action} text-navy-900 underline underline-offset-4`}>
              See the place
            </Link>
          </div>
          {kind === "market" && startHour === null && <p className="mt-2 text-sm text-ink-soft">This day is already full, so drop in only if you have time.</p>}
          {kind === "market" && (
            <div className="mt-6">
              <MarketGuide marketId={place.id} />
            </div>
          )}
        </div>
      </details>
    </li>
  );
}
