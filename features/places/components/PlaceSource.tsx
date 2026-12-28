// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Place } from "@/types/place";
import { getSource } from "@/lib/data/sources";

const day = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** Where a place's details come from, when we last read them, and whether anyone from Yatranama has been there. */
export function PlaceSource({ place }: { place: Place }) {
  const label = getSource(place.source)?.label ?? "Our own research";
  return (
    <section aria-labelledby="source-title" className="border-t border-sandstone-300 pt-6">
      <h2 id="source-title" className="font-display text-xl text-navy-900">Where this comes from</h2>
      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-ink-soft">
        <dt>Source</dt>
        <dd className="text-ink">
          {place.sourceUrl ? <a href={place.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{label}</a> : label}
        </dd>
        <dt>Last checked</dt>
        <dd className="text-ink">{day(place.retrievedAt)}</dd>
        <dt>In person</dt>
        <dd className="text-ink">{place.visitedOn ? `Visited by our team on ${day(place.visitedOn)}` : "Not yet. We read about this place, we haven’t been there. Confirm timings before a long trip."}</dd>
      </dl>
    </section>
  );
}
