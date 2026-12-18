// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { allLucknowPlaces } from "@/lib/data/index";
import { metroTours } from "@/features/transport/lib/metro-tours";
import { LUCKNOW_METRO_RED_LINE } from "@/lib/data/metro-stations.lucknow";
import { Button } from "@/components/ui/Button";
import { MetroLineDiagram } from "./MetroLineDiagram";

/** Homepage band: the Red Line, and how many walks start from it. */
export function MetroTeaser() {
  const tours = metroTours(allLucknowPlaces);
  const sights = new Set(tours.flatMap((t) => t.stops.map((s) => s.place.id))).size;
  return (
    <section className="bg-jaali relative overflow-hidden px-6 py-16 md:py-24">
      <div className="mx-auto grid max-w-6xl items-center gap-10 md:grid-cols-2">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-saffron-600">
            <span lang="hi" className="font-display text-lg normal-case tracking-normal text-gulabi-500">मेट्रो</span> · Metro tours
          </p>
          <h2 className="mt-2 font-display text-[clamp(1.9rem,6.5vw,3rem)] leading-[1.08] text-navy-900">Ride the Red Line, walk the rest.</h2>
          <p className="mt-4 max-w-lg text-ink-soft">
            {LUCKNOW_METRO_RED_LINE.length} stations from the airport to Munshipulia. We worked out which stations put you within a
            walk of {sights} places in our guide, with the walk, the time and the fare, and we tell you honestly where the metro
            doesn&rsquo;t reach yet.
          </p>
          <div className="mt-8">
            <Button href="/metro" variant="primary">
              See metro tours
            </Button>
          </div>
        </div>
        <div className="lift rounded-[2rem] bg-navy-950 p-4 text-ivory shadow-xl ring-1 ring-gold-400/40">
          <MetroLineDiagram highlight={tours.map((t) => t.station.name)} className="h-auto w-full" />
        </div>
      </div>
    </section>
  );
}
