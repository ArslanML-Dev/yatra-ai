"use client";

import Link from "next/link";
import type { Place } from "@/types/place";
import { formatMinutes } from "@/lib/utils/format";
import { PlaceImage } from "./PlaceImage";
import { SavedToggle } from "./SavedToggle";

/** "Evening; a musical fountain show..." -> "Evening": the card shows the gist, the page has the rest. */
function shortBestTime(text: string): string {
  const first = text.split(/[;,(]/)[0].trim();
  return first.length > 34 ? `${first.slice(0, 32).trimEnd()}…` : first;
}

export function PlaceCard({ place, priority }: { place: Place; priority?: boolean }) {
  return (
    <div className="group relative flex flex-col overflow-hidden rounded-2xl border-2 border-sandstone-300/80 bg-white shadow-soft transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-1 hover:border-saffron-400/60 hover:shadow-lift focus-within:-translate-y-1 focus-within:border-saffron-400/60 focus-within:shadow-lift">
      <div className="absolute right-3 top-3 z-10 rounded-full bg-white/90 backdrop-blur">
        <SavedToggle placeId={place.id} placeName={place.name} />
      </div>
      <Link href={`/place/${place.id}`} className="flex flex-1 flex-col">
        <div className="relative h-48 w-full overflow-hidden bg-sandstone-100">
          <PlaceImage
            place={place}
            sizes="(min-width: 768px) 33vw, 100vw"
            priority={priority}
            className="object-cover transition-transform duration-500 group-hover:scale-105 group-focus-within:scale-105"
          />
        </div>
        <div className="flex flex-1 flex-col gap-2.5 border-t-4 border-saffron-500 p-5">
          <h3 className="font-display text-xl leading-tight text-navy-900">{place.name}</h3>
          {place.category === "food" && place.subcategory !== "dessert" && place.subcategory !== "sweets" && (
            <span
              className={`w-fit rounded-full px-2.5 py-0.5 text-xs font-bold ${
                place.dietary === "vegetarian" ? "bg-green-100 text-green-800" : place.dietary === "non-veg" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-900"
              }`}
            >
              {place.dietary === "vegetarian" ? "● Pure veg" : place.dietary === "non-veg" ? "● Non-veg" : "● Veg & non-veg"}
            </span>
          )}
          <p className="line-clamp-2 text-[0.95rem] leading-6 tracking-[0.005em] text-ink/85">{place.description}</p>
          <div className="mt-auto flex flex-wrap gap-2 pt-2 text-[13px] font-semibold text-navy-900">
            {place.estimatedVisitMinutes > 0 && (
              <span className="rounded-full border border-sandstone-300 px-3 py-1">⏱ {formatMinutes(place.estimatedVisitMinutes)}</span>
            )}
            {place.bestTime && <span className="rounded-full border border-sandstone-300 px-3 py-1">🕒 {shortBestTime(place.bestTime)}</span>}
          </div>
        </div>
      </Link>
    </div>
  );
}
