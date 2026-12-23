"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { useEffect, useState } from "react";
import type { Itinerary } from "@/types/itinerary";
import type { Place } from "@/types/place";
import { loadSnapshot } from "@/lib/providers/snapshot-essentials-provider";
import { MIN_DAYS_FOR_HOTEL, rankHotels, stopCoordinates, wantedClass, type HotelPick } from "./auto-pick";

/** The best hotels for this plan, best first. Null while loading. */
export function useHotelPicks(itinerary: Itinerary | undefined, placesById: Map<string, Place>, count = 4): HotelPick[] | null {
  const [picks, setPicks] = useState<HotelPick[] | null>(null);
  useEffect(() => {
    if (!itinerary || itinerary.days.length < MIN_DAYS_FOR_HOTEL) return;
    let live = true;
    void loadSnapshot().then((snapshot) => {
      if (!live) return;
      const hotels = (snapshot?.cats.hotel ?? []).flatMap(([id, name, lat, lng, , kind, stars]) =>
        name ? [{ id, name, coordinates: { lat, lng }, kind: kind || undefined, stars: stars || undefined }] : [],
      );
      setPicks(rankHotels(hotels, stopCoordinates(itinerary, placesById), wantedClass({ ...itinerary.preferences, days: itinerary.days.length }), count));
    });
    return () => {
      live = false;
    };
  }, [itinerary, placesById, count]);
  return picks;
}
