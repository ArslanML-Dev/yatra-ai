// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Coordinates } from "@/types/place";
import { railStations } from "@/features/transport/trains/data";
import type { Spot } from "./SpotField";
import { hubsNear } from "./suggest";

let airports: Promise<Spot[]> | null = null;
function indianAirports(): Promise<Spot[]> {
  airports ??= fetch("/flights/airports.json?v=1")
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`airports ${r.status}`))))
    .then((rows: [string, string, string, number, number, string][]) => rows.filter((a) => a[5] === "IN").map(([, city, , lat, lng]) => ({ name: `${city} airport`, coordinates: { lat, lng } })));
  airports.catch(() => (airports = null));
  return airports;
}

/** The stations and airport near a point, from the train and flight data kept on this site. */
export async function loadHubs(at: Coordinates): Promise<Spot[]> {
  const [stations, flights] = await Promise.all([railStations(), indianAirports()]);
  return hubsNear(at, stations, flights);
}
