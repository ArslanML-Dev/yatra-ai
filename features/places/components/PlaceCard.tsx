"use client";

import Link from "next/link";
import type { Place } from "@/types/place";
import { formatMinutes } from "@/lib/utils/format";
import { NOT_CONFIRMED } from "@/lib/places/hours";
import { CATEGORY_WORLD } from "@/lib/theme/worlds";
import { PlaceImage } from "./PlaceImage";
import { SavedToggle } from "./SavedToggle";

/** "Evening; a musical fountain show..." -> "Evening": the card shows the gist, the page has the rest. */
function shortBestTime(text: string): string {
  const first = text.split(/[;,(]|\. /)[0].trim();
  if (first.length <= 34) return first;
  // Too long for the card: drop the reason, then the second choice. Never half a word.
  const time = first.split(" for ")[0];
  return time.length > 34 ? time.split(/ (?:or|into) /)[0] : time;
}

export function PlaceCard({ place, priority, loves }: { place: Place; priority?: boolean; loves?: number }) {
  return (
    <div data-reveal className="group relative flex flex-col rounded-2xl bg-white p-3 shadow-soft transition-shadow duration-200 hover:shadow-lift focus-within:shadow-lift">
      <div className="absolute right-3 top-3 z-10 rounded-full bg-white/90 backdrop-blur">
        <SavedToggle placeId={place.id} placeName={place.name} />
      </div>
      <Link href={`/place/${place.id}`} data-tint={CATEGORY_WORLD[place.category]} className="place-card flex flex-1 flex-col">
        <div className="cut w-full">
          <div className="cut-photo">
            <PlaceImage place={place} sizes="(min-width: 768px) 33vw, 100vw" priority={priority} />
          </div>
        </div>
        <div className="flex flex-1 flex-col gap-2 px-1 pb-1 pt-4">
          <h3 className="font-display text-2xl leading-none text-navy-900 underline-offset-4 group-hover:underline">{place.name}</h3>
          {place.category === "food" && place.subcategory !== "dessert" && place.subcategory !== "sweets" && (
            <span
              className={`w-fit rounded-lg px-2.5 py-0.5 text-xs font-bold ${
                place.dietary === "vegetarian" ? "bg-green-100 text-green-800" : place.dietary === "non-veg" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-900"
              }`}
            >
              {place.dietary === "vegetarian" ? "● Pure veg" : place.dietary === "non-veg" ? "● Non-veg" : "● Veg & non-veg"}
            </span>
          )}
          <p className="line-clamp-2 text-base leading-snug text-ink-soft">{place.description}</p>
          {place.category !== "transport" && (
            <p className="text-base leading-snug text-ink-soft">{place.openingHours?.weekdayText.join(". ") ?? NOT_CONFIRMED}</p>
          )}
          <p className="mt-auto pt-2 text-base font-semibold text-navy-900">
            {[place.estimatedVisitMinutes > 0 && formatMinutes(place.estimatedVisitMinutes), place.bestTime && shortBestTime(place.bestTime), loves && `Loved by ${loves}`].filter(Boolean).join(" · ")}
          </p>
        </div>
      </Link>
    </div>
  );
}
