"use client";

import { useState } from "react";
import type { Place } from "@/types/place";
import { useTrip } from "@/features/itinerary/trip/use-trip";
import { PlaceCard } from "./PlaceCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { toast } from "@/components/ui/Toasts";
import { countLove } from "../loves";

/**
 * `allPlaces` is fetched server-side (see app/saved/page.tsx) since the
 * curated place data is static; which of them are saved is client-only
 * (localStorage via useTrip), so the filter has to happen here.
 */
export function SavedPlacesList({ allPlaces }: { allPlaces: Place[] }) {
  const { savedPlaceIds, setSaved, hydrated, trip, addStop } = useTrip();
  const [chosen, setChosen] = useState<Set<string> | null>(null);
  const saved = allPlaces.filter((place) => savedPlaceIds.includes(place.id));

  // The browser's storage is read after the first paint; until then, the shape of what is coming.
  if (!hydrated) {
    return (
      <div role="status" aria-label="Loading your saved places" className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => <Skeleton key={i} className="h-96 rounded-2xl" />)}
      </div>
    );
  }

  if (saved.length === 0) {
    return (
      <EmptyState
        title="No saved places yet"
        description="Tap the heart on any place and it waits for you here."
        action={<Button href="/explore">Explore Lucknow</Button>}
      />
    );
  }

  const picked = saved.filter((p) => chosen?.has(p.id));

  function pick(id: string) {
    setChosen((old) => {
      const next = new Set(old);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  function removePicked() {
    const ids = picked.map((p) => p.id);
    setSaved(ids, false);
    countLove(ids, false);
    setChosen(null);
    toast(ids.length === 1 ? "1 place removed" : `${ids.length} places removed`, { undo: () => { setSaved(ids, true); countLove(ids, true); } });
  }

  function addPicked() {
    if (!trip) return;
    const days = trip.itinerary.days;
    const already = new Set(days.flatMap((d) => d.slots.map((s) => s.placeId)));
    const fresh = picked.filter((p) => !already.has(p.id));
    // Each one goes to the day that is emptiest by then.
    const load = days.map((d) => ({ day: d.dayNumber, stops: d.slots.length }));
    for (const place of fresh) {
      const lightest = load.reduce((a, b) => (b.stops < a.stops ? b : a));
      addStop(lightest.day, place);
      lightest.stops++;
    }
    setChosen(null);
    toast(fresh.length === 0 ? "Already in your trip" : fresh.length === 1 ? "1 place added to your trip" : `${fresh.length} places added to your trip`);
  }

  const small = "min-h-11 rounded-lg px-4 font-semibold disabled:opacity-50";
  return (
    <div className="handoff">
      {saved.length > 1 && (
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <button type="button" aria-pressed={chosen !== null} onClick={() => setChosen(chosen ? null : new Set())} className={`${small} border border-sandstone-300 bg-white text-navy-900`}>
            {chosen ? "Cancel" : "Choose several"}
          </button>
          {chosen && (
            <>
              <button type="button" onClick={() => setChosen(new Set(saved.map((p) => p.id)))} className={`${small} text-navy-900 underline underline-offset-4`}>All</button>
              {trip && <button type="button" disabled={picked.length === 0} onClick={addPicked} className={`${small} bg-navy-900 text-ivory`}>Add to my trip</button>}
              <button type="button" disabled={picked.length === 0} onClick={removePicked} className={`${small} text-red-700`}>Remove</button>
              <span role="status" className="text-ink-soft">{picked.length} chosen</span>
            </>
          )}
        </div>
      )}
      <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {saved.map((place) => (
          <li key={place.id} className="relative grid">
            <PlaceCard place={place} />
            {chosen && (
              <label className={`absolute inset-0 z-20 cursor-pointer rounded-2xl border-4 ${chosen.has(place.id) ? "border-saffron-600" : "border-transparent"}`}>
                <span className="absolute left-4 top-4 grid h-11 w-11 place-items-center rounded-lg bg-white shadow-soft">
                  <input type="checkbox" checked={chosen.has(place.id)} onChange={() => pick(place.id)} aria-label={`Choose ${place.name}`} className="h-6 w-6 accent-saffron-600" />
                </span>
              </label>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
