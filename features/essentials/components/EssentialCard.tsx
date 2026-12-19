"use client";

import Link from "next/link";
import type { EssentialPOI } from "@/types/essentials";
import type { Coordinates } from "@/types/place";
import { formatEssentialCategoryLabel } from "@/lib/utils/format";
import { formatDistanceKm } from "@/lib/geo/format-distance";
import { useDirectionsLink } from "@/lib/geo/use-directions-link";
import { IllustrativeThumb } from "@/components/ui/IllustrativeThumb";
import { EssentialIcon } from "./EssentialIcon";

/** "water_park" -> "Water park". */
export function kindLabel(kind?: string): string | null {
  if (!kind) return null;
  const s = kind.replace(/_/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/**
 * One nearby place. The thumbnail is a real photo when OpenStreetMap
 * links one, otherwise an illustrative photo of the same kind of place.
 */
export function EssentialCard({ poi, origin, thumbnail = true }: { poi: EssentialPOI; origin?: Coordinates; thumbnail?: boolean }) {
  const directions = useDirectionsLink(poi.coordinates, origin, poi.name);
  const kind = kindLabel(poi.kind);

  return (
    <div className="flex items-start gap-3 rounded-xl border border-sandstone-200/70 bg-white p-3">
      {thumbnail ? (
        poi.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={poi.photo} alt={`Photo of ${poi.name}`} loading="lazy" className="h-22 w-22 shrink-0 rounded-lg object-cover" />
        ) : (
          <IllustrativeThumb kind={poi.kind ?? poi.category} label={poi.name} />
        )
      ) : (
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sandstone-100 text-navy-700">
          <EssentialIcon category={poi.category} className="h-5 w-5" />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-saffron-600">
          <EssentialIcon category={poi.category} className="h-3.5 w-3.5" />
          {kind && poi.category === "kids" ? kind : formatEssentialCategoryLabel(poi.category)}
        </p>
        <p className="mt-0.5 truncate font-display text-base text-navy-900">{poi.name}</p>
        {poi.address && <p className="mt-0.5 truncate text-xs text-ink-soft">{poi.address}</p>}
        <div className="mt-2 flex items-center gap-3 text-xs">
          <span className="text-ink-soft/80">{formatDistanceKm(poi.distanceKm)} away</span>
          {directions && (
            <Link href={directions.url} className="font-semibold text-saffron-600 underline">
              🧭 Navigate
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
