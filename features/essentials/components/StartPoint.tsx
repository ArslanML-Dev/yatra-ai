"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { Icon } from "@/components/ui/Icon";
import { STAY_AREAS } from "@/features/hotels/lib/areas";
import { SpotField, type Spot } from "@/features/transport/directions/SpotField";

/** Areas people stay in, offered before anything is typed. */
const AREAS: Spot[] = STAY_AREAS.map((a) => ({ name: a.name, coordinates: a.center, detail: "Area to stay in" }));

/** Where "nearby" is measured from: where the visitor is now, always on offer, or their hotel. */
export function StartPoint({
  here,
  stay,
  value,
  locating,
  error,
  onHere,
  onSpot,
}: {
  /** The visitor's own position is in use. */
  here: boolean;
  /** The hotel in their trip, if they chose one. */
  stay: Spot | null;
  /** The hotel or place in use. */
  value: Spot | null;
  locating: boolean;
  error: string | null;
  onHere: () => void;
  onSpot: (spot: Spot) => void;
}) {
  const option = (on: boolean) => `inline-flex min-h-12 items-center gap-2 rounded-md px-5 text-lg font-semibold ${on ? "bg-navy-900 text-ivory" : "border-2 border-navy-900 text-navy-900 hover:bg-sandstone-200"}`;
  const atStay = stay !== null && value?.name === stay.name;
  return (
    <section aria-labelledby="start-point" className="mt-8">
      <h2 id="start-point" className="text-[1.65rem] leading-tight text-navy-900">Near where?</h2>
      <div className="mt-3 flex flex-wrap items-start gap-3">
        <button type="button" onClick={onHere} disabled={locating} aria-pressed={here} className={option(here)}>
          <Icon name="compass" /> {locating ? "Finding you…" : "Current location"}
        </button>
        {stay && (
          <button type="button" onClick={() => onSpot(stay)} aria-pressed={atStay} className={option(atStay)}>
            <Icon name="bed" /> {stay.name}
          </button>
        )}
        <div className="w-full max-w-md sm:w-96">
          <SpotField label="Hotel" placeholder="Your hotel, or any place" value={atStay ? null : value} first={AREAS} spots={AREAS} near={null} onPick={onSpot} onLocate={onHere} />
        </div>
      </div>
      {error && !here && (
        <p role="alert" className="mt-3 max-w-xl text-base text-ink">
          {error} You can also type your hotel.
        </p>
      )}
    </section>
  );
}
