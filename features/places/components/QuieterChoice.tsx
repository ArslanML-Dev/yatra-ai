"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import Link from "next/link";
import { toast } from "@/components/ui/Toasts";
import { useTrip } from "@/features/itinerary/trip/use-trip";
import { quieterThan } from "@/lib/data/quieter-places";
import { roadKm } from "@/features/transport/lib/fare";
import { fitsDietary } from "@/types/user-preferences";
import type { Place } from "@/types/place";

/** "Too crowded?" One calmer place, and a swap if this one is in the visitor's trip. */
export function QuieterChoice({ place, allPlaces }: { place: Place; allPlaces: Place[] }) {
  const { trip, replaceStop, replaceTrip } = useTrip();
  const choice = quieterThan(place.id);
  const other = allPlaces.find((p) => p.id === choice?.id);
  if (!choice || !other || !fitsDietary(other, trip?.itinerary.preferences.foodPreferences?.dietary)) return null;

  const slots = trip?.itinerary.days.flatMap((d) => d.slots) ?? [];
  const slot = slots.find((s) => s.placeId === place.id && !s.locked && !s.visited);
  const already = slots.some((s) => s.placeId === other.id);

  function swap() {
    if (!trip || !slot || !other) return;
    const before = trip;
    replaceStop(slot.id, other);
    toast(`${other.name} is in your trip instead`, { undo: () => replaceTrip(before) });
  }

  return (
    <section>
      <h2 className="font-display text-xl text-navy-900">Too crowded?</h2>
      <p className="mt-2 text-ink">
        Try <Link href={`/place/${other.id}`} className="font-semibold text-saffron-600 underline underline-offset-4">{other.name}</Link>, usually quieter and about {Math.max(1, Math.round(roadKm(place.coordinates, other.coordinates)))} km away. {choice.why}
      </p>
      {already ? (
        <p className="mt-2 text-ink-soft">It&rsquo;s already in your trip.</p>
      ) : (
        slot && (
          <button type="button" onClick={swap} className="mt-3 min-h-11 rounded-xl bg-navy-900 px-4 font-semibold text-ivory hover:bg-navy-800">
            Swap it into my trip
          </button>
        )
      )}
      <p className="mt-2 text-sm text-ink-soft">We don&rsquo;t have live crowd counts. This is from what each place is usually like.</p>
    </section>
  );
}
