"use client";

import Link from "next/link";
import type { EssentialPOI } from "@/types/essentials";
import type { Coordinates } from "@/types/place";
import { formatDistanceKm } from "@/lib/geo/format-distance";
import { useDirectionsLink } from "@/lib/geo/use-directions-link";

/** "water_park" -> "Water park". */
export function kindLabel(kind?: string): string | null {
  if (!kind) return null;
  const s = kind.replace(/_/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** One nearby place, for a list. Its number, when given, is the number on its pin. */
export function EssentialCard({ poi, origin, number }: { poi: EssentialPOI; origin?: Coordinates; number?: number }) {
  const directions = useDirectionsLink(poi.coordinates, origin, poi.name);
  const kind = poi.category === "kids" ? kindLabel(poi.kind) : null;

  return (
    <li className="flex items-center gap-4 border-b border-sandstone-300 py-4">
      {number !== undefined && <span className="w-7 shrink-0 self-start text-right text-xl font-bold text-saffron-600">{number}</span>}
      <div className="min-w-0 flex-1">
        <p className="font-display text-xl leading-tight text-navy-900 [overflow-wrap:anywhere]">{poi.name}</p>
        {(kind || poi.address) && <p className="mt-0.5 text-base leading-snug text-ink-soft">{[kind, poi.address].filter(Boolean).join(", ")}</p>}
        <p className="mt-0.5 text-base text-ink">{formatDistanceKm(poi.distanceKm)} away</p>
      </div>
      {poi.photo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={poi.photo} alt="" loading="lazy" className="h-16 w-16 shrink-0 rounded-md object-cover" />
      )}
      {directions && (
        <Link href={directions.url} aria-label={`Directions to ${poi.name}`} className="flex min-h-11 shrink-0 items-center text-base font-semibold text-saffron-600 underline underline-offset-4">
          Directions
        </Link>
      )}
    </li>
  );
}
