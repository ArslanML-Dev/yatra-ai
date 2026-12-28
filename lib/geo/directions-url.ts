import type { Coordinates } from "@/types/place";

export const SITE_URL = "https://yatra-ai-xi.vercel.app";

const pair = (c: Coordinates) => `${c.lat.toFixed(5)},${c.lng.toFixed(5)}`;

/** Yatranama's own directions page: road route on our map, time, fair fares
 * and turn-by-turn steps. Used everywhere instead of a third-party maps
 * app. Without `origin` the page starts from the traveller's location. */
export function buildDirectionsHref(
  destination: Coordinates,
  origin?: Coordinates,
  mode: "driving" | "walking" = "driving",
  name?: string,
  originName?: string,
): string {
  // Commas stay readable ("to=26.85,80.94") so the link is easy to read in a text message.
  const parts = [`to=${pair(destination)}`];
  if (origin) parts.push(`from=${pair(origin)}`);
  if (mode === "walking") parts.push("mode=walk");
  if (name) parts.push(`name=${encodeURIComponent(name)}`);
  if (origin && originName) parts.push(`fromName=${encodeURIComponent(originName)}`);
  return `/directions?${parts.join("&")}`;
}

/** The same page as a full link, for messages sent outside the app. */
export function absoluteDirectionsUrl(destination: Coordinates, name?: string): string {
  return SITE_URL + buildDirectionsHref(destination, undefined, "driving", name);
}

/** Parses "lat,lng" from a query string; null when malformed. */
export function parseLatLng(value: string | null | undefined): Coordinates | null {
  const m = value?.match(/^(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)$/);
  if (!m) return null;
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
}

export function getDirectionsLink(destination: Coordinates, origin?: Coordinates, name?: string): { url: string; label: string } {
  return { url: buildDirectionsHref(destination, origin, "driving", name), label: "Yatranama map" };
}
