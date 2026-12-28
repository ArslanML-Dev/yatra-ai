// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import Link from "next/link";
import type { Place } from "@/types/place";
import { PlaceImage } from "./PlaceImage";
import { SavedToggle } from "./SavedToggle";

/** One line of the menu: what it is, what it is known for, and its photo. */
export function MenuRow({ place, loves }: { place: Place; loves?: number }) {
  return (
    <li className="flex gap-1 border-b border-sandstone-300 py-5 sm:gap-4">
      <Link href={`/place/${place.id}`} className="group flex min-w-0 flex-1 gap-4">
        <span className="menu-photo">
          <PlaceImage place={place} sizes="7rem" iconSize="sm" />
        </span>
        <span className="min-w-0">
          <span className="block font-display text-[1.4rem] leading-tight text-navy-900 underline-offset-4 group-hover:underline sm:text-2xl">{place.name}</span>
          <span className="mt-1.5 line-clamp-3 text-base leading-snug text-ink">{place.whyVisit ?? place.description}</span>
          {loves && <span className="mt-1 block text-base text-ink-soft">Loved by {loves}</span>}
        </span>
      </Link>
      <SavedToggle placeId={place.id} placeName={place.name} />
    </li>
  );
}
