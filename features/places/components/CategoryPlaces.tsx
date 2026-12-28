"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Place, PlaceCategory } from "@/types/place";
import { CATEGORY_WORLD } from "@/lib/theme/worlds";
import { PlaceCard } from "./PlaceCard";

/** A category's hand-picked places. Food has a page of its own: see FoodMenu. */
export function CategoryPlaces({ category, places, loves }: { category: PlaceCategory; places: Place[]; loves: Record<string, number> }) {
  return (
    <div data-list={CATEGORY_WORLD[category]} className="place-list grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
      {places.map((place) => (
        <PlaceCard key={place.id} place={place} loves={loves[place.id]} />
      ))}
    </div>
  );
}
