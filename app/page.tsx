// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { selectMonumentHighlights } from "@/lib/data/select-homepage-highlights";
import { GateHero } from "@/features/home/components/GateHero";
import { QuickTasks } from "@/features/home/components/QuickTasks";
import { FoodSpread } from "@/features/home/components/FoodSpread";
import { CityNow } from "@/features/home/components/CityNow";
import { Monuments } from "@/features/home/components/Monuments";
import { HowItWorks } from "@/features/home/components/HowItWorks";
import { MoodGrid } from "@/features/home/components/MoodGrid";
import { PlainTalk } from "@/features/home/components/PlainTalk";
import { TripCatalog } from "@/features/itinerary/components/TripCatalog";
import { Button } from "@/components/ui/Button";

export default async function Home() {
  const provider = getPlaceProvider("lucknow");
  const places = await provider.getAllPlaces("lucknow");

  const highlights = selectMonumentHighlights(places, 8);

  return (
    <div className="home">
      <GateHero />
      <QuickTasks />
      <div className="mx-auto max-w-7xl px-4 empty:hidden sm:px-6">
        <TripCatalog places={places} limit={3} />
      </div>
      <Monuments places={highlights} />
      <CityNow />
      <MoodGrid places={places} />
      <FoodSpread />
      <HowItWorks />
      <PlainTalk />

      {/* The line painted on Lucknow's own welcome signs. */}
      <section className="relative overflow-hidden bg-[#050505] text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/lucknow/gate-night.webp" loading="lazy" alt="Rumi Darwaza at night, seen from straight ahead" className="mx-auto h-[34rem] w-full object-cover object-[50%_38%] sm:h-[44rem] lg:ml-auto lg:mr-0 lg:h-[50rem] lg:w-[52%]" />
        <div className="closing-words px-4 pb-14 sm:px-6 lg:absolute lg:inset-y-0 lg:left-0 lg:flex lg:w-[56%] lg:flex-col lg:justify-center lg:pb-0 lg:pl-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))]">
          <h2 lang="hi" className="text-[clamp(2.4rem,6vw,5rem)] leading-[1.2] text-white">मुस्कुराइए, आप लखनऊ में हैं</h2>
          <p className="mt-3 text-xl text-white/80">&ldquo;Smile, you are in Lucknow.&rdquo; The city writes it on its own welcome signs.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button href="/plan" className="min-h-14 rounded-[2px] px-8">Plan my trip</Button>
            <Button href="/explore" className="min-h-14 rounded-[2px] border border-white/50 bg-transparent px-8 text-white hover:bg-white/10">See the city</Button>
          </div>
        </div>
      </section>
    </div>
  );
}
