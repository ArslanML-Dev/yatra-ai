// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import Link from "next/link";
import type { Place, PlaceCategory } from "@/types/place";
import { ECHOES } from "@/lib/data/lucknow-echoes";
import { CATEGORY_WORLD } from "@/lib/theme/worlds";
import { PlaceImage } from "./PlaceImage";

/** Three places from other corners of the city with something in common with this one. A list to read, not more cards. */
export function Echoes({ category, places }: { category: PlaceCategory; places: Place[] }) {
  const echoes = (ECHOES[category] ?? []).flatMap(({ id, line }) => {
    const place = places.find((p) => p.id === id);
    return place ? [{ place, line }] : [];
  });
  if (!echoes.length) return null;
  return (
    <section aria-labelledby="echoes-title" className="mx-auto max-w-6xl px-4 pb-14 pt-4 sm:px-6">
      <h2 id="echoes-title" className="text-[clamp(1.9rem,5vw,2.75rem)] leading-tight text-navy-900">In the same spirit</h2>
      <ol className="mt-4">
        {echoes.map(({ place, line }) => (
          <li key={place.id} data-reveal className="border-b border-sandstone-300 last:border-0">
            <Link href={`/place/${place.id}`} data-tint={CATEGORY_WORLD[place.category]} className="group flex items-center gap-5 py-5 sm:gap-10">
              <span className="cut block w-28 shrink-0 sm:w-44">
                <span className="cut-photo block"><PlaceImage place={place} sizes="176px" iconSize="sm" /></span>
              </span>
              <span className="min-w-0">
                <span className="block font-display text-[1.35rem] leading-snug text-navy-900 sm:text-3xl">{line}</span>
                <span className="mt-1 block text-lg font-semibold text-saffron-600 underline-offset-4 group-hover:underline">{place.name}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
