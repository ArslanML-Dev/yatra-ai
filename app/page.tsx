// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { selectMonumentHighlights } from "@/lib/data/select-homepage-highlights";
import { CinematicHero } from "@/features/home/components/CinematicHero";
import { FAR_HOLES, FAR_LAYER, MID_HOLES, MID_LAYER, SKYLINE_H, SKYLINE_W } from "@/features/home/components/LucknowSkyline";
import { HighlightsGrid } from "@/features/home/components/HighlightsGrid";
import { SectionHub } from "@/features/home/components/SectionHub";
import { TripCatalog } from "@/features/itinerary/components/TripCatalog";
import { MoodGrid } from "@/features/home/components/MoodGrid";
import { Button } from "@/components/ui/Button";

export default async function Home() {
  const provider = getPlaceProvider("lucknow");
  const places = await provider.getAllPlaces("lucknow");

  const highlights = selectMonumentHighlights(places, 8);

  return (
    <div>
      <CinematicHero />

      <SectionHub />
      <div className="mx-auto max-w-6xl px-6 empty:hidden">
        <TripCatalog places={places} limit={3} />
      </div>
      <MoodGrid places={places} />
      <HighlightsGrid places={highlights} />

      {/* Finale: the city at dusk again, closing the page the way the hero opened it. */}
      <section
        className="relative isolate overflow-hidden px-6 pb-[max(9rem,min(28vw,24rem))] pt-20 text-center md:pt-28"
        style={{ background: "linear-gradient(180deg,#041a1e 0%,#082a2f 30%,#3a2a4a 58%,#a8435f 78%,#e0702a 100%)" }}
      >
        <div className="pointer-events-none absolute bottom-[-4%] left-1/2 -z-10 h-[20rem] w-[20rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,#ffe6a8_0%,#f4a14f_34%,rgba(224,112,42,0.3)_56%,transparent_70%)] md:h-[30rem] md:w-[30rem]" aria-hidden="true" />
        <svg viewBox={`0 0 ${SKYLINE_W} ${SKYLINE_H}`} preserveAspectRatio="xMidYMax slice" className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[max(7rem,min(26.25vw,22rem))] w-full" aria-hidden="true">
          <mask id="finale-far" maskUnits="userSpaceOnUse" x="0" y="0" width={SKYLINE_W} height={SKYLINE_H}>
            <rect width={SKYLINE_W} height={SKYLINE_H} fill="white" />
            <path d={FAR_HOLES} fill="black" />
          </mask>
          <mask id="finale-mid" maskUnits="userSpaceOnUse" x="0" y="0" width={SKYLINE_W} height={SKYLINE_H}>
            <rect width={SKYLINE_W} height={SKYLINE_H} fill="white" />
            <path d={MID_HOLES} fill="black" />
          </mask>
          <path d={FAR_LAYER} fill="#7a3550" opacity="0.85" mask="url(#finale-far)" />
          <path d={MID_LAYER} fill="#3b1d2c" mask="url(#finale-mid)" />
        </svg>
        <div className="relative mx-auto max-w-2xl">
          <p lang="hi" className="font-display text-2xl text-[#f4a14f]">
            चलिए, लखनऊ घूमें
          </p>
          <h2 className="mt-3 font-display text-[clamp(2rem,6.5vw,3rem)] leading-[1.08] text-[#fbf4e6]">Plan your Lucknow trip</h2>
          <p className="mx-auto mt-4 max-w-lg text-[#fbf4e6]/80">Tell Yatra how many days you have and what you like. You get a day-by-day plan with a hotel, routes and costs, and you can change any of it.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Button href="/plan" variant="primary">
              Plan my Lucknow trip
            </Button>
            <Button href="/explore" variant="secondary">
              Explore Lucknow
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
