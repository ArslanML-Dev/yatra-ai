// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Place } from "@/types/place";
import { haversineDistanceKm } from "@/lib/geo/distance";
import { LUCKNOW_METRO_RED_LINE, type MetroStation } from "@/lib/data/metro-stations.lucknow";

/**
 * Metro tours: get off at a Red Line station and walk to what's around
 * it. Everything here is computed from our place data and the OSM
 * station list; nothing is hand-written per station.
 */

/** A comfortable walk from the station, straight-line distance. */
export const WALK_RADIUS_KM = 1.5;
const WALK_KMH = 4.5;
/** Two arrival points travellers actually start from. */
export const AIRPORT_INDEX = 0;
export const CHARBAGH_INDEX = LUCKNOW_METRO_RED_LINE.findIndex((s) => s.name === "Charbagh Railway Station");

export interface TourStop {
  place: Place;
  /** Straight-line km from the previous point (station for the first stop). */
  legKm: number;
}

export interface MetroTour {
  station: MetroStation;
  index: number;
  stops: TourStop[];
  walkKm: number;
  /** Walking plus time at each stop, back to the station. */
  minutes: number;
  fromAirport: number;
  fromCharbagh: number;
}

export interface BeyondTheLine {
  place: Place;
  station: MetroStation;
  km: number;
}

const at = (s: MetroStation) => ({ lat: s.lat, lng: s.lng });

/**
 * Approximate single-journey fare by number of stations travelled, from
 * the published slab chart (₹10 to ₹60). Confirm at the counter.
 */
export function fareEstimate(stations: number): number {
  if (stations <= 2) return 10;
  if (stations === 3) return 15;
  if (stations <= 6) return 20;
  if (stations <= 9) return 30;
  if (stations <= 13) return 40;
  if (stations <= 17) return 50;
  return 60;
}

/** Nearest-neighbour walk from the station through the given places. */
function orderWalk(station: MetroStation, places: Place[]): TourStop[] {
  const left = [...places];
  const out: TourStop[] = [];
  let here = at(station);
  while (left.length) {
    let best = 0;
    let bestKm = Infinity;
    left.forEach((p, i) => {
      const km = haversineDistanceKm(here, p.coordinates);
      if (km < bestKm) [best, bestKm] = [i, km];
    });
    const [p] = left.splice(best, 1);
    out.push({ place: p, legKm: bestKm });
    here = p.coordinates;
  }
  return out;
}

/** Tours for every station with at least two places within a walk. */
export function metroTours(places: Place[], maxStops = 5): MetroTour[] {
  const visitable = places.filter((p) => p.category !== "transport");
  const tours: MetroTour[] = [];
  LUCKNOW_METRO_RED_LINE.forEach((station, index) => {
    const near = visitable
      .map((p) => ({ p, km: haversineDistanceKm(at(station), p.coordinates) }))
      .filter((x) => x.km <= WALK_RADIUS_KM)
      .sort((a, b) => a.km - b.km)
      .slice(0, maxStops)
      .map((x) => x.p);
    if (near.length < 2) return;
    const stops = orderWalk(station, near);
    const back = haversineDistanceKm(stops[stops.length - 1].place.coordinates, at(station));
    const walkKm = stops.reduce((sum, s) => sum + s.legKm, 0) + back;
    const minutes = Math.round((walkKm / WALK_KMH) * 60 + stops.reduce((sum, s) => sum + s.place.estimatedVisitMinutes, 0));
    tours.push({
      station,
      index,
      stops,
      walkKm,
      minutes,
      fromAirport: Math.abs(index - AIRPORT_INDEX),
      fromCharbagh: Math.abs(index - CHARBAGH_INDEX),
    });
  });
  return tours;
}

/** Heritage sights the metro doesn't reach yet, with the closest station. */
export function beyondTheLine(places: Place[]): BeyondTheLine[] {
  return places
    .filter((p) => p.category === "heritage")
    .map((place) => {
      let best = { station: LUCKNOW_METRO_RED_LINE[0], km: Infinity };
      for (const s of LUCKNOW_METRO_RED_LINE) {
        const km = haversineDistanceKm(at(s), place.coordinates);
        if (km < best.km) best = { station: s, km };
      }
      return { place, ...best };
    })
    .filter((b) => b.km > WALK_RADIUS_KM)
    .sort((a, b) => a.km - b.km);
}

export interface StationGuide {
  station: MetroStation;
  index: number;
  /** Places within a walk, nearest first. */
  walk: { place: Place; km: number }[];
  /** The nearest places beyond a walk (e-rickshaw or auto), up to 3 within 6 km. */
  ride: { place: Place; km: number }[];
  fromAirport: number;
  fromCharbagh: number;
  /** What the station connects to, where that is a fixed fact of the line. */
  interchange?: string;
}

const INTERCHANGE: Record<string, string> = {
  "Chaudhary Charan Singh International Airport": "Lucknow airport, terminal access",
  "Charbagh Railway Station": "Charbagh railway station (main intercity trains)",
  "Alambagh Bus Station": "Alambagh inter-state bus terminal",
};

/** A guide for every station on the line: what's within a walk and
 * what's a short ride away, with stations-to-ride from the airport and
 * Charbagh for the fare. */
export function stationGuide(places: Place[]): StationGuide[] {
  const visitable = places.filter((p) => p.category !== "transport");
  return LUCKNOW_METRO_RED_LINE.map((station, index) => {
    const byKm = visitable
      .map((place) => ({ place, km: haversineDistanceKm(at(station), place.coordinates) }))
      .sort((a, b) => a.km - b.km);
    return {
      station,
      index,
      walk: byKm.filter((x) => x.km <= WALK_RADIUS_KM),
      ride: byKm.filter((x) => x.km > WALK_RADIUS_KM && x.km <= 6).slice(0, 3),
      fromAirport: Math.abs(index - AIRPORT_INDEX),
      fromCharbagh: Math.abs(index - CHARBAGH_INDEX),
      interchange: INTERCHANGE[station.name],
    };
  });
}
