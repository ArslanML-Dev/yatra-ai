// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { createLocalStore } from "@/lib/utils/local-store";
import type { Coordinates } from "@/types/place";
import type { NamedLocation } from "@/types/trip";

/** The hotel or area the traveller chose. Plans start from here. */
export interface Stay {
  label: string;
  coordinates: Coordinates;
}

function parseStay(raw: unknown): Stay | null {
  const v = raw as Stay | null;
  if (!v || typeof v.label !== "string" || typeof v.coordinates?.lat !== "number" || typeof v.coordinates?.lng !== "number") return null;
  return { label: v.label.slice(0, 80), coordinates: { lat: v.coordinates.lat, lng: v.coordinates.lng } };
}

export const stayStore = createLocalStore<Stay | null>("yatra-stay", parseStay, null);

export function stayAsAccommodation(stay: Stay | null): NamedLocation | null {
  return stay ? { label: stay.label, coordinates: stay.coordinates, source: "user-stated", capturedAt: new Date().toISOString() } : null;
}
