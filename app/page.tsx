// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { ruleBasedAIProvider } from "@/lib/providers/rule-based-ai-provider";
import { selectMonumentHighlights } from "@/lib/data/select-homepage-highlights";
import { selectRepresentativePlace } from "@/lib/data/select-representative-place";
import { HeroCarousel } from "@/components/home/HeroCarousel";
import { HeroHeadline } from "@/components/home/HeroHeadline";
import { PlanStoryboard, type StoryDay } from "@/components/home/PlanStoryboard";
import { HighlightsGrid } from "@/components/home/HighlightsGrid";
import { TwoSidesSection } from "@/components/home/TwoSidesSection";
import { Button } from "@/components/ui/Button";

/** The sentence the homepage storyboard plans, live, with the real engine. */
const DEMO_SENTENCE = "2 days in Lucknow with friends, we love kebabs and old monuments, relaxed pace";

export default async function Home() {
  const provider = getPlaceProvider("lucknow");
  const [destination, places] = await Promise.all([
    provider.getDestination("lucknow"),
    provider.getAllPlaces("lucknow"),
  ]);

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
  const prefs = demo.preferences;
  const chips = [
    `${prefs.days} days`,
    prefs.group,
    ...prefs.interests,
    `${prefs.pace} pace`,
  ];

  return (
    <div>
      {/* Hero: a travel poster. Words left, the city framed in a Rumi Darwaza arch right. */}
      <section className="bg-jaali relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-6 pt-10 pb-16 md:grid-cols-[1.1fr_0.9fr] md:pt-16 md:pb-24">
          <div className="relative z-10">
            <p className="flex items-center gap-3 text-sm font-semibold uppercase tracking-[0.25em] text-saffron-600">
              <span lang="hi" className="font-display text-xl normal-case tracking-normal text-gulabi-500">लखनऊ</span>
              Lucknow trip planner
            </p>
            <HeroHeadline />
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-ink-soft">
              Tell it your trip in one line, in English, Hindi or Hinglish. Get a day-wise plan where each day stays in one
              part of the city, with food stops at meal times and the walking kept sane.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button href="/plan" variant="primary">
                Plan my trip
              </Button>
              <Button href="/explore" variant="outline">
                Explore Lucknow
              </Button>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-soft">
              <li>✦ No sign-up</li>
              <li>✦ Works offline once opened</li>
              <li>✦ Split costs over UPI</li>
            </ul>
          </div>

          <div className="relative mx-auto w-full max-w-[22rem] md:max-w-none">
            {/* Arch outline sitting behind the photo, offset like a printed misregistration. */}
            <svg width="0" height="0" className="absolute" aria-hidden="true">
              <clipPath id="mehrab-clip" clipPathUnits="objectBoundingBox">
                <path d="M0 1 L0 .38 C0 .17 .15 .06 .5 0 C.85 .06 1 .17 1 .38 L1 1 Z" />
              </clipPath>
            </svg>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full translate-x-3 -translate-y-3 text-saffron-500" aria-hidden="true">
              <path d="M0 100 L0 38 C0 17 15 6 50 0 C85 6 100 17 100 38 L100 100" fill="none" stroke="currentColor" strokeWidth="3" vectorEffect="non-scaling-stroke" />
            </svg>
            <div className="bg-jaali-light relative aspect-[5/6] bg-navy-900" style={{ clipPath: "url(#mehrab-clip)" }}>
              {/* Artwork under the photos: shows while they load, or offline. */}
              <svg viewBox="0 0 100 120" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
                <circle cx="50" cy="52" r="20" fill="#e0702a" opacity="0.9" />
                {[0, 1, 2, 3].map((i) => (
                  <path
                    key={i}
                    d={`M${14 + i * 9} 120 L${14 + i * 9} ${64 + i * 6} C${14 + i * 9} ${50 + i * 7} ${26 + i * 6} ${40 + i * 7} 50 ${34 + i * 8} C${74 - i * 6} ${40 + i * 7} ${86 - i * 9} ${50 + i * 7} ${86 - i * 9} ${64 + i * 6} L${86 - i * 9} 120`}
                    fill="none"
                    stroke={i % 2 ? "#f4a14f" : "#e7b54a"}
                    strokeWidth="0.8"
                    opacity={0.9 - i * 0.15}
                  />
                ))}
                <text x="50" y="108" textAnchor="middle" fontSize="14" fill="#fbf4e6" fontFamily="var(--font-yatra)">
                  लखनऊ
                </text>
              </svg>
              <HeroCarousel images={destination?.heroImages ?? []} scrim="soft" />
            </div>
            <div className="stamp absolute -bottom-5 -left-4 flex h-24 w-24 rotate-[-12deg] flex-col items-center justify-center bg-ivory text-center text-gulabi-500 md:-left-10">
              <span className="font-display text-lg leading-none">Pehle</span>
              <span className="font-display text-lg leading-none">aap</span>
              <span className="mt-1 text-[0.55rem] uppercase tracking-widest">Lucknow</span>
            </div>
          </div>
        </div>
      </section>

      {/* How it works, shown rather than told. */}
      <section className="mx-auto max-w-6xl px-6 py-16 md:py-24">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-saffron-600">Dekhiye, plan kaise banta hai</p>
            <h2 className="mt-2 font-display text-[clamp(1.9rem,6.5vw,3rem)] leading-[1.08] text-navy-900">One sentence in. A city sorted by neighbourhood out.</h2>
          </div>
          <div className="stitch w-40 text-saffron-500" aria-hidden="true" />
        </div>
        <PlanStoryboard sentence={DEMO_SENTENCE} chips={chips} places={storyPlaces} days={storyDays} />
      </section>

      <HighlightsGrid places={highlights} />
      <TwoSidesSection
        heritagePlace={selectRepresentativePlace(places, "heritage")}
        modernPlace={selectRepresentativePlace(places, "modern")}
      />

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
