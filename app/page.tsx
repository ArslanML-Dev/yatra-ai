// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { ruleBasedAIProvider } from "@/lib/providers/rule-based-ai-provider";
import { selectMonumentHighlights } from "@/lib/data/select-homepage-highlights";
import { CinematicHero } from "@/features/home/components/CinematicHero";
import { CityIntro } from "@/features/explore/CityIntro";
import { LUCKNOW_REEL } from "@/features/explore/lucknow-reel";
import { GatewayReveal } from "@/features/home/components/GatewayReveal";
import { ScrollScene } from "@/features/home/components/ScrollScene";
import { GodsEyeMap, type FlyStop } from "@/features/map/components/GodsEyeMap";
import { MetroTeaser } from "@/features/transport/metro/MetroTeaser";
import { PlanStoryboard, type StoryDay } from "@/features/home/components/PlanStoryboard";
import { HighlightsGrid } from "@/features/home/components/HighlightsGrid";
import { MoodGrid } from "@/features/home/components/MoodGrid";
import { Button } from "@/components/ui/Button";

/** The sentence the homepage storyboard plans, live, with the real engine. */
const DEMO_SENTENCE = "2 days in Lucknow with friends, we love kebabs and old monuments, relaxed pace";

export default async function Home() {
  const provider = getPlaceProvider("lucknow");
  const places = await provider.getAllPlaces("lucknow");

  const highlights = selectMonumentHighlights(places, 8);
  const demo = await ruleBasedAIProvider.planTrip(DEMO_SENTENCE, places);
  const byId = new Map(places.map((p) => [p.id, p]));
  const storyPlaces = places.map((p) => ({ id: p.id, name: p.name, lat: p.coordinates.lat, lng: p.coordinates.lng }));
  const storyDays: StoryDay[] = demo.itinerary.days.map((d) => ({
    dayNumber: d.dayNumber,
    theme: d.theme,
    stops: d.slots.flatMap((s) => {
      const p = byId.get(s.placeId);
      return p ? [{ id: p.id, name: p.name, lat: p.coordinates.lat, lng: p.coordinates.lng }] : [];
    }),
  }));
  const flyStops: FlyStop[] = demo.itinerary.days.flatMap((d) =>
    d.slots.flatMap((slot) => {
      const p = byId.get(slot.placeId);
      return p ? [{ id: `${d.dayNumber}-${p.id}`, name: p.name, lat: p.coordinates.lat, lng: p.coordinates.lng, tag: `Day ${d.dayNumber}`, note: p.whyVisit, placeId: p.id }] : [];
    }),
  );
  const prefs = demo.preferences;
  const chips = [
    `${prefs.days} days`,
    prefs.group,
    ...prefs.interests,
    `${prefs.pace} pace`,
  ];

  return (
    <div>
      <CinematicHero />

      {/* Walk through the darwaza into Lucknow in nine shots: monuments, food and chikankari. */}
      <GatewayReveal>
        <CityIntro scenes={LUCKNOW_REEL} city="Lucknow" heading="h2" calm className="h-full" tagline="Monuments lit in gold, kebabs that melt, chikankari stitched by hand." />
      </GatewayReveal>

      {/* How it works, shown rather than told. */}
      <section className="mx-auto max-w-6xl px-6 py-16 md:py-24">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-saffron-600">Dekhiye, plan kaise banta hai</p>
            <h2 className="mt-2 font-display text-[clamp(1.9rem,6.5vw,3rem)] leading-[1.08] text-navy-900">One sentence in. A city sorted by neighbourhood out.</h2>
          </div>
          <div className="stitch w-40 text-saffron-500" aria-hidden="true" />
        </div>
        <ScrollScene>
          <PlanStoryboard sentence={DEMO_SENTENCE} chips={chips} places={storyPlaces} days={storyDays} />
        </ScrollScene>
      </section>

      {/* God's-eye view: the same plan, flown over in 3D. */}
      <section className="relative overflow-hidden bg-navy-950 py-16 text-ivory md:py-24">
        <div className="bg-jaali-light pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
        <div className="relative mx-auto max-w-6xl px-6">
          <div className="mb-10 max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-gold-400">Upar se dekhiye · God&rsquo;s-eye view</p>
            <h2 className="mt-2 font-display text-[clamp(1.9rem,6.5vw,3rem)] leading-[1.08]">
              Then rise above the city and <span className="text-gold-foil">fly the whole trip.</span>
            </h2>
            <p className="mt-4 text-[#f3dfc6]">
              Every plan opens as a tilted 3D Lucknow built from OpenStreetMap. The camera glides stop to stop while the route draws
              itself, and an AI guide can tell each place&rsquo;s story out loud.
            </p>
          </div>
          <ScrollScene>
            <GodsEyeMap stops={flyStops} autoPlay narration className="h-[30rem] md:h-[38rem]" />
          </ScrollScene>
        </div>
      </section>

      <MetroTeaser />

      <MoodGrid places={places} />
      <HighlightsGrid places={highlights} />

      <section className="bg-jaali-light relative overflow-hidden bg-navy-950 px-6 py-20 text-center">
        <div className="relative mx-auto max-w-2xl">
          <p lang="hi" className="font-display text-2xl text-saffron-400">
            चलिए, लखनऊ घूमें
          </p>
          <h2 className="mt-3 font-display text-[clamp(2rem,6.5vw,3rem)] leading-[1.08] text-ivory">Your Lucknow, planned the Nawabi way.</h2>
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
