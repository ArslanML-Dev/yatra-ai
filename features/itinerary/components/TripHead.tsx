// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Itinerary } from "@/types/itinerary";
import type { Place } from "@/types/place";
import { Baradari, type View } from "@/components/world/Baradari";

/** Landmarks look better in an arch than a plate or a shop does. */
const SCENIC = ["heritage", "culture", "riverfront_evening", "parks"];
const ARCHES = 3;
const GATE: View = { src: "/places/rumi-darwaza.webp" };

/** One picture for each arch: this trip's own sights first, then its other stops. */
export function tripViews(itinerary: Itinerary, placesById: Map<string, Place>): View[] {
  const stops = itinerary.days
    .flatMap((d) => d.slots.filter((s) => !s.skipped))
    .map((s) => placesById.get(s.placeId))
    .filter((p): p is Place => Boolean(p?.images[0]));
  const sights = stops.filter((p) => SCENIC.includes(p.category));
  const pictures = new Set([...sights, ...stops].map((p) => p.images[0].url));
  const views = [...pictures].slice(0, ARCHES).map((src) => ({ src }));
  return views.length === ARCHES ? views : [views[0] ?? GATE];
}

interface TripHeadProps {
  itinerary: Itinerary;
  placesById: Map<string, Place>;
  summary?: string;
  facts: string[];
}

/** The top of a finished trip: its name, and its own stops seen through a baradari. */
export function TripHead({ itinerary, placesById, summary, facts }: TripHeadProps) {
  return (
    <section className="trip-head">
      <div className="trip-head-scene">
        <Baradari views={tripViews(itinerary, placesById)} />
      </div>
      <div className="trip-head-words">
        <p lang="hi" className="text-xl sm:text-2xl">आपकी लखनऊ यात्रा</p>
        <h1 className="mt-1 text-[clamp(2.2rem,6vw,4rem)] leading-[1.02]">Your Lucknow trip</h1>
        {summary && <p className="mt-3 text-lg leading-snug text-white/90">{summary}</p>}
        <ul className="trip-facts">
          {facts.map((fact) => (
            <li key={fact}>{fact}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
