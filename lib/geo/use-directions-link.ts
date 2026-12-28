"use client";

import type { Coordinates } from "@/types/place";
import { getDirectionsLink } from "./directions-url";

/** Directions to `destination` on Yatranama's own map; undefined until there is one. */
export function useDirectionsLink(destination: Coordinates | undefined, origin?: Coordinates, name?: string) {
  return destination ? getDirectionsLink(destination, origin, name) : undefined;
}
