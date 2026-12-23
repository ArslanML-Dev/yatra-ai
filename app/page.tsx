// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { selectMonumentHighlights } from "@/lib/data/select-homepage-highlights";
import { StationHero } from "@/features/home/components/StationHero";
import { CoachWindows } from "@/features/home/components/CoachWindows";
import { DepartureBoard } from "@/features/home/components/DepartureBoard";
import { TripCatalog } from "@/features/itinerary/components/TripCatalog";
import { MoodGrid } from "@/features/home/components/MoodGrid";
import { Button } from "@/components/ui/Button";

export default async function Home() {
  const provider = getPlaceProvider("lucknow");
  const places = await provider.getAllPlaces("lucknow");

  const highlights = selectMonumentHighlights(places, 8);

  return (
    <div>
      <StationHero />

      <DepartureBoard />
      <div className="mx-auto max-w-7xl px-4 empty:hidden sm:px-6">
        <TripCatalog places={places} limit={3} />
      </div>
      <CoachWindows places={highlights} />
      <MoodGrid places={places} />

      {/* The station announcement every traveller in India knows. */}
      <section className="overflow-hidden bg-board px-4 py-16 text-board-ink sm:px-6 md:py-24">
        <div className="mx-auto max-w-7xl">
          <h2 lang="hi" data-drift className="text-[clamp(2.5rem,9vw,7rem)] leading-[1.05]">यात्रीगण कृपया ध्यान दें</h2>
          <div className="mt-6 grid gap-6 md:grid-cols-[1.4fr_1fr] md:items-end">
            <p className="max-w-2xl text-xl leading-snug md:text-2xl">
              Passengers, your attention please. Tell Yatra how many days you have and what you like. You get a day-by-day plan with a hotel, routes and costs, and you can change any of it.
            </p>
            <div className="flex flex-wrap gap-3 md:justify-end">
              <Button href="/plan" className="bg-board-ink text-white hover:bg-[#2b3036]">Plan my Lucknow trip</Button>
              <Button href="/explore" className="border-2 border-board-ink bg-transparent text-board-ink hover:bg-saffron-400">Explore Lucknow</Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
