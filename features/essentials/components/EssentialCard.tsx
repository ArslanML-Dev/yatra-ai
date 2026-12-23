"use client";

import Link from "next/link";
import type { EssentialPOI } from "@/types/essentials";
import type { Coordinates } from "@/types/place";
import { formatEssentialCategoryLabel } from "@/lib/utils/format";
import { formatDistanceKm } from "@/lib/geo/format-distance";
import { useDirectionsLink } from "@/lib/geo/use-directions-link";
import { EssentialIcon } from "./EssentialIcon";

/** "water_park" -> "Water park". */
export function kindLabel(kind?: string): string | null {
  if (!kind) return null;
  const s = kind.replace(/_/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/**
 * One nearby place. The thumbnail is a real photo when OpenStreetMap
 * links one, otherwise an icon for the kind of place.
 */
export function EssentialCard({ poi, origin, thumbnail = true }: { poi: EssentialPOI; origin?: Coordinates; thumbnail?: boolean }) {
  const directions = useDirectionsLink(poi.coordinates, origin, poi.name);
  const kind = kindLabel(poi.kind);

  return (
    <div className="flex items-start gap-3 rounded-xl border border-sandstone-200/70 bg-white p-3">
      {thumbnail && poi.photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={poi.photo} alt={`Photo of ${poi.name}`} loading="lazy" className="h-22 w-22 shrink-0 rounded-lg object-cover" />
      ) : (
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-sandstone-100 text-navy-700">
          <EssentialIcon category={poi.category} className="h-6 w-6" />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-saffron-600">
          {kind && poi.category === "kids" ? kind : formatEssentialCategoryLabel(poi.category)}
        </p>
        <p className="mt-0.5 truncate font-display text-base text-navy-900">{poi.name}</p>
        {poi.address && <p className="mt-0.5 truncate text-xs text-ink-soft">{poi.address}</p>}
        <div className="mt-2 flex items-center gap-3 text-xs">
          <span className="text-ink-soft/80">{formatDistanceKm(poi.distanceKm)} away</span>
          {directions && (
            <Link href={directions.url} className="flex min-h-11 items-center text-sm font-semibold text-saffron-600 underline underline-offset-2">
              Navigate
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
