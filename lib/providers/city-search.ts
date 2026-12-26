// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Coordinates } from "@/types/place";
import { cached, cacheKey } from "@/lib/cache/shared-cache";
import { createBreaker } from "@/lib/server/breaker";

/**
 * Finds anything in Lucknow that OpenStreetMap knows about, through Photon,
 * a free search service that forgives typos. Server only: one CDN-cached
 * answer per query, however many people type it.
 */
export interface CityResult extends Coordinates {
  name: string;
  /** "Petrol pump · Gomti Nagar" */
  detail: string;
}

/** West, south, east, north of Greater Lucknow. */
const BOX = [80.75, 26.7, 81.15, 27.02] as const;
/** India with its islands; the country code settles the borders. */
const INDIA = [68, 6, 97.6, 37.5] as const;
/** Hazratganj, the middle of the city. */
const CENTRE = { lat: 26.8505, lng: 80.9465 };
const RADIUS_KM = 12;
const TIMEOUT_MS = 5000;

interface PhotonFeature {
  geometry?: { coordinates?: [number, number] };
  properties?: { name?: string; osm_key?: string; osm_value?: string; street?: string; district?: string; locality?: string; city?: string; state?: string; countrycode?: string };
}

/** Photon's reply as results: named, inside the city, no repeats. */
export function readPhoton(body: unknown, limit: number): CityResult[] {
  const features = (body as { features?: PhotonFeature[] } | null)?.features;
  if (!Array.isArray(features)) return [];
  const seen = new Set<string>();
  const out: CityResult[] = [];
  for (const { geometry, properties: p } of features) {
    const [lng, lat] = geometry?.coordinates ?? [NaN, NaN];
    if (!p?.name || !(lng >= BOX[0] && lng <= BOX[2] && lat >= BOX[1] && lat <= BOX[3])) continue;
    const kind = (p.osm_value && p.osm_value !== "yes" ? p.osm_value : (p.osm_key ?? "place")).replace(/_/g, " ");
    const area = p.district ?? p.locality ?? p.street ?? p.city;
    const key = `${p.name}|${area}`.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ name: p.name, detail: [kind[0].toUpperCase() + kind.slice(1), area].filter(Boolean).join(" · "), lat, lng });
    if (out.length === limit) break;
  }
  return out;
}

/** Photon's reply as places anywhere in India, told apart by city and state. */
export function readPhotonIndia(body: unknown, limit: number): CityResult[] {
  const features = (body as { features?: PhotonFeature[] } | null)?.features;
  if (!Array.isArray(features)) return [];
  const out = new Map<string, CityResult>();
  for (const { geometry, properties: p } of features) {
    const [lng, lat] = geometry?.coordinates ?? [NaN, NaN];
    if (!p?.name || p.countrycode !== "IN" || !Number.isFinite(lng) || !Number.isFinite(lat)) continue;
    const detail = [p.city === p.name ? undefined : p.city, p.state].filter(Boolean).join(", ") || "India";
    const key = `${p.name}|${detail}`.toLowerCase();
    if (!out.has(key) && out.size < limit) out.set(key, { name: p.name, detail, lat, lng });
  }
  return [...out.values()];
}

const KEEP_SECONDS = 24 * 60 * 60;
const breaker = createBreaker();

function photon(path: string, params: Record<string, string>): Promise<unknown> {
  return cached(cacheKey("photon", path, params), KEEP_SECONDS, () => askPhoton(path, params));
}

async function askPhoton(path: string, params: Record<string, string>): Promise<unknown> {
  const base = process.env.PHOTON_URL || "https://photon.komoot.io";
  if (!breaker.allows()) throw new Error("Photon is resting");
  try {
    const res = await fetch(`${base}${path}?${new URLSearchParams({ lang: "en", ...params })}`, {
      headers: { "User-Agent": "YatraAI/1.0 (non-commercial travel app; place search)" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`Photon ${res.status}`);
    const body: unknown = await res.json();
    breaker.report(true);
    return body;
  } catch (error) {
    breaker.report(false);
    throw error;
  }
}

/** By name, spelling mistakes allowed. */
export async function searchCityByName(query: string, limit = 6): Promise<CityResult[]> {
  const body = await photon("/api/", { q: query, bbox: BOX.join(","), lat: String(CENTRE.lat), lon: String(CENTRE.lng), limit: String(limit * 2) });
  return readPhoton(body, limit);
}

/** By name, anywhere in India. */
export async function searchIndiaByName(query: string, limit = 5): Promise<CityResult[]> {
  return readPhotonIndia(await photon("/api/", { q: query, bbox: INDIA.join(","), limit: String(limit * 3) }), limit);
}

/** By kind, nearest the city centre first; `tag` is "amenity:fuel". */
export async function searchCityByKind(tag: string, limit = 8): Promise<CityResult[]> {
  const body = await photon("/reverse", { lat: String(CENTRE.lat), lon: String(CENTRE.lng), radius: String(RADIUS_KM), osm_tag: tag, limit: String(limit * 4) });
  return readPhoton(body, limit);
}
