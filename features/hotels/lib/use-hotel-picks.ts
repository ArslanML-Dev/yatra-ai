"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { useEffect, useState } from "react";
import type { Itinerary } from "@/types/itinerary";
import type { Place } from "@/types/place";
import { MIN_DAYS_FOR_HOTEL, rankHotels, stopCoordinates, wantedClass, type HotelPick } from "./auto-pick";
import { loadHotels, type HotelList } from "./hotel-list";

/** The best hotels for this plan, best first. Null while loading. */
export function useHotelPicks(itinerary: Itinerary | undefined, placesById: Map<string, Place>, count = 4): HotelPick[] | null {
  const [picks, setPicks] = useState<HotelPick[] | null>(null);
  useEffect(() => {
    if (!itinerary || itinerary.days.length < MIN_DAYS_FOR_HOTEL) return;
    let live = true;
    void loadHotels().then(({ hotels }) => {
      if (live) setPicks(rankHotels(hotels, stopCoordinates(itinerary, placesById), wantedClass({ ...itinerary.preferences, days: itinerary.days.length }), count));
    });
    return () => {
      live = false;
    };
  }, [itinerary, placesById, count]);
  return picks;
}

/** The whole hotel list, loaded once `wanted` is true. Null while loading. */
export function useHotels(wanted = true): HotelList | null {
  const [list, setList] = useState<HotelList | null>(null);
  useEffect(() => {
    if (!wanted) return;
    let live = true;
    void loadHotels().then((l) => live && setList(l));
    return () => {
      live = false;
    };
  }, [wanted]);
  return list;
}
