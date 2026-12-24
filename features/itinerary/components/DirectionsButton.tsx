// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import Link from "next/link";
import type { Coordinates } from "@/types/place";
import { buildDirectionsHref } from "@/lib/geo/directions-url";
import { Icon } from "@/components/ui/Icon";

interface Point {
  name: string;
  coordinates: Coordinates;
}

/** The way to a stop, always in sight: opens the route map with both ends filled in. */
export function DirectionsButton({ to, from, className = "", quiet = false }: { to: Point; from?: Point; className?: string; /** Outlined, for a list where every row has one. */ quiet?: boolean }) {
  return (
    <Link
      href={buildDirectionsHref(to.coordinates, from?.coordinates, "driving", to.name, from?.name)}
      aria-label={`Directions to ${to.name}`}
      className={`flex min-h-12 items-center justify-center gap-2 rounded-lg px-5 text-base font-bold ${quiet ? "border border-sandstone-300 text-navy-900 hover:bg-sandstone-100" : "bg-board text-board-ink hover:bg-saffron-400"} ${className}`}
    >
      <Icon name="compass" /> Directions
    </Link>
  );
}
