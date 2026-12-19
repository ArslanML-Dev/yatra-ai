"use client";

import { fitsDietary } from "@/types/user-preferences";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Place } from "@/types/place";
import { useTrip } from "@/features/itinerary/trip/use-trip";
import { useProfile } from "@/features/profile/lib/use-profile";
import { postAi } from "@/lib/ai/client";
import { haversineDistanceKm } from "@/lib/geo/distance";
import { findNearestPlaces } from "@/lib/geo/nearest-places";
import { formatDistanceWithSource } from "@/lib/geo/format-distance";

const MIN_CURATED_BEFORE_FALLBACK = 3;
const MAX_RESULTS = 5;

interface NearbySuggestionsProps {
  origin: Place;
  curatedNearby: Place[];
  allPlaces: Place[];
  framing: "around-this-place" | "whats-next";
}

const COPY = {
  "around-this-place": {
    title: "Around this place",
    subtitle: "Recommended because it's nearby, or pairs naturally with this stop.",
  },
  "whats-next": {
    title: "What should you do next?",
    subtitle: "A few options near your last stop.",
  },
};

export function NearbySuggestions({ origin, curatedNearby, allPlaces, framing }: NearbySuggestionsProps) {
  const { trip, addStop } = useTrip();
  const copy = COPY[framing];

  const curated = curatedNearby.map((place) => ({
    place,
    distanceKm: haversineDistanceKm(origin.coordinates, place.coordinates),
  }));
  const fallback =
    curated.length < MIN_CURATED_BEFORE_FALLBACK
      ? findNearestPlaces(origin.coordinates, allPlaces, {
          excludeIds: [origin.id, ...curated.map((r) => r.place.id)],
          limit: MAX_RESULTS - curated.length,
          maxKm: 5,
        })
      : [];
  // Gemini re-orders these by the traveller's stated preferences (trip
  // first, else saved profile). No preferences or no AI: distance order.
  const { profile } = useProfile();
  const preferences = trip?.itinerary.preferences ?? profile?.preferences;
  // Veg travellers never see a non-veg (or unverified) food suggestion.
  const byDistance = [...curated, ...fallback]
    .filter((r) => fitsDietary(r.place, preferences?.foodPreferences?.dietary))
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, MAX_RESULTS);
  const rankKey = JSON.stringify([origin.id, byDistance.map((r) => r.place.id), preferences ?? null]);
  const [ranking, setRanking] = useState<{ key: string; ranked: { placeId: string; reason?: string }[] } | null>(null);

  useEffect(() => {
    const [originId, candidateIds, prefs] = JSON.parse(rankKey) as [string, string[], unknown];
    if (!prefs || candidateIds.length < 2) return;
    let cancelled = false;
    postAi<{ ranked: { placeId: string; reason?: string }[] }>("/api/ai/rank", { originId, candidateIds, preferences: prefs }).then(
      (res) => {
        if (!cancelled && res) setRanking({ key: rankKey, ranked: res.ranked });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [rankKey]);

  const ranked = ranking?.key === rankKey ? ranking.ranked : null;
  const order = new Map(ranked?.map((r, i) => [r.placeId, i]) ?? []);
  const results = ranked
    ? [...byDistance].sort((a, b) => (order.get(a.place.id) ?? 99) - (order.get(b.place.id) ?? 99))
    : byDistance;
  const reasonFor = (id: string) => ranked?.find((r) => r.placeId === id)?.reason;

  if (results.length === 0) return null;

  function handleAdd(place: Place) {
    const dayNumber = trip?.itinerary.days[0]?.dayNumber;
    if (!dayNumber) return;
    addStop(dayNumber, place);
  }

  return (
    <div>
      <h2 className="font-display text-xl text-navy-900">{copy.title}</h2>
      <p className="mt-1 text-sm text-ink-soft">
        {ranked ? "Ordered for your preferences, nearest first otherwise." : copy.subtitle}
      </p>
      <ul className="mt-4 flex flex-col gap-2">
        {results.map(({ place, distanceKm }) => (
          <li
            key={place.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sandstone-200/70 px-4 py-3 text-sm"
          >
            <div className="min-w-0">
              <Link href={`/place/${place.id}`} className="font-medium text-navy-900 hover:underline">
                {place.name}
              </Link>
              <p className="text-xs text-ink-soft">
                {formatDistanceWithSource(distanceKm, origin.name)}
              </p>
              {reasonFor(place.id) && <p className="mt-0.5 text-xs italic text-ink-soft">For you: {reasonFor(place.id)}</p>}
            </div>
            {trip ? (
              <button
                type="button"
                onClick={() => handleAdd(place)}
                className="shrink-0 rounded-full bg-navy-900 px-4 py-1.5 text-xs font-medium text-ivory transition-colors hover:bg-navy-800"
              >
                Add to my trip
              </button>
            ) : (
              <span className="shrink-0 text-xs text-ink-soft/60">Start a trip to add this</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
