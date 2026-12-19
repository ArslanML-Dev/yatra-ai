// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Metadata } from "next";
import Link from "next/link";
import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { LUCKNOW_METRO_RED_LINE } from "@/lib/data/metro-stations.lucknow";
import { beyondTheLine, fareEstimate, metroTours, stationGuide } from "@/features/transport/lib/metro-tours";
import { StationDirectory } from "@/features/transport/metro/StationDirectory";
import { MetroLineDiagram } from "@/features/transport/metro/MetroLineDiagram";
import { MetroCompare } from "@/features/transport/components/MetroCompare";
import { MetroToursClient, type TourView } from "@/features/transport/metro/MetroToursClient";

export const metadata: Metadata = {
  title: "Metro tours of Lucknow — Yatra AI",
  description: "Walks that start at Lucknow Metro Red Line stations, with distances, time, fares and a 3D flyover.",
};

export default async function MetroPage() {
  const places = await getPlaceProvider("lucknow").getAllPlaces("lucknow");
  const tours: TourView[] = metroTours(places).map((t) => ({
    station: { name: t.station.name, nameHi: t.station.nameHi, lat: t.station.lat, lng: t.station.lng },
    stops: t.stops.map((s) => ({
      id: s.place.id,
      name: s.place.name,
      lat: s.place.coordinates.lat,
      lng: s.place.coordinates.lng,
      legKm: s.legKm,
      whyVisit: s.place.whyVisit,
      category: s.place.category,
    })),
    walkKm: t.walkKm,
    minutes: t.minutes,
    fromAirport: t.fromAirport,
    fromCharbagh: t.fromCharbagh,
    fareAirport: fareEstimate(t.fromAirport),
    fareCharbagh: fareEstimate(Math.max(1, t.fromCharbagh)),
  }));
  const beyond = beyondTheLine(places).slice(0, 6);
  const guide = stationGuide(places);
  const line = LUCKNOW_METRO_RED_LINE.map((s) => [s.lng, s.lat] as [number, number]);

  return (
    <div>
      <section className="relative overflow-hidden bg-navy-950 px-6 py-14 text-ivory md:py-20">
        <div className="bg-jaali-light pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 md:grid-cols-2">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-gold-400">
              <span lang="hi" className="font-display text-lg normal-case tracking-normal text-[#ffd9a0]">लखनऊ मेट्रो</span> · Metro tours
            </p>
            <h1 className="no-ornament mt-3 font-display text-[clamp(2.4rem,8vw,4.5rem)] leading-[0.98]">
              Ride the <span className="text-[#ff6b7f]">Red Line</span>, <span className="text-gold-foil">walk the rest.</span>
            </h1>
            <p className="mt-5 max-w-lg text-[#f3dfc6]">
              {LUCKNOW_METRO_RED_LINE.length} stations, CCS Airport to Munshipulia. Pick a station, see what&rsquo;s within a
              walk, and fly the walk in 3D before you go.
            </p>
            <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#f3dfc6]">
              <li>✦ Fares about ₹10 to ₹60</li>
              <li>✦ Usual hours about 6 am to 10 pm</li>
              <li>✦ Same line from the airport and Charbagh</li>
            </ul>
          </div>
          <MetroLineDiagram highlight={tours.map((t) => t.station.name)} className="h-auto w-full text-ivory" />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 pt-10">
        <MetroCompare />
      </section>

      <section className="mx-auto max-w-6xl px-6 py-14">
        <h2 className="font-display text-[clamp(1.8rem,6vw,2.6rem)] text-navy-900">Every station, at a glance</h2>
        <p className="mt-2 max-w-2xl text-ink-soft">
          All {guide.length} Red Line stations: what you can walk to, what&rsquo;s a short ride away, fares and directions.
        </p>
        <nav aria-label="Jump to a station" className="mt-6 flex gap-2 overflow-x-auto pb-2">
          {guide.map((g) => (
            <a
              key={g.station.osmNodeId}
              href={`#station-${g.index + 1}`}
              className="shrink-0 rounded-full border border-sandstone-200 bg-white px-3 py-1.5 text-xs font-medium text-navy-900 hover:border-[#d7263d]"
            >
              {g.index + 1}. {g.station.name.replace("Chaudhary Charan Singh International Airport", "Airport")}
            </a>
          ))}
        </nav>
        <div className="mt-6">
          <StationDirectory guide={guide} />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-14">
        <h2 className="font-display text-[clamp(1.8rem,6vw,2.6rem)] text-navy-900">Walks from the station</h2>
        <p className="mt-2 max-w-2xl text-ink-soft">
          Each walk starts and ends at the station and links every place in our guide within 1.5 km of it, nearest first.
        </p>
        <div className="mt-8">
          <MetroToursClient tours={tours} line={line} />
        </div>
      </section>

      <section className="bg-sandstone-100 px-6 py-14">
        <div className="mx-auto max-w-6xl">
          <h2 className="font-display text-[clamp(1.8rem,6vw,2.6rem)] text-navy-900">Where the metro doesn&rsquo;t reach yet</h2>
          <p className="mt-2 max-w-2xl text-ink-soft">
            The old city&rsquo;s monuments sit west of the Red Line. Ride to the nearest station below, then take an e-rickshaw
            or auto. The planned Blue Line (Charbagh to Vasant Kunj, via Aminabad and Chowk) is meant to close this gap but isn&rsquo;t
            open yet.
          </p>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {beyond.map((b) => (
              <li key={b.place.id} className="lift rounded-2xl bg-white p-5 ring-1 ring-sandstone-200">
                <Link href={`/place/${b.place.id}`} className="font-display text-xl text-navy-900 hover:underline">
                  {b.place.name}
                </Link>
                <p className="mt-2 text-sm text-ink-soft">
                  Nearest station: <strong className="text-ink">{b.station.name}</strong>, {b.km.toFixed(1)} km away. Take an
                  e-rickshaw or auto from there.
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
