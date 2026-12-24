// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Metadata } from "next";
import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { PlannerForm } from "@/features/planner/components/PlannerForm";
import { TripCatalog } from "@/features/itinerary/components/TripCatalog";
import type { PlaceCategory } from "@/types/place";

const MOODS: PlaceCategory[] = ["heritage", "food", "shopping", "parks", "riverfront_evening", "culture"];

export const metadata: Metadata = {
  title: "Plan My Lucknow Trip — Yatra AI",
  description: "Tell us how much time you have, your mood, food and budget. Get a Lucknow plan that fits.",
};

export default async function PlanPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[]; mood?: string | string[] }>;
}) {
  const { q, mood } = await searchParams;
  const initialText = (Array.isArray(q) ? q[0] : q)?.slice(0, 1000);
  const moodRaw = Array.isArray(mood) ? mood[0] : mood;
  const initialMood = MOODS.find((m) => m === moodRaw);
  const provider = getPlaceProvider("lucknow");
  const places = await provider.getTripPlaces("lucknow");

  return (
    <>
      <PlannerForm places={places} initialText={initialText} initialMood={initialMood} />
      <div className="mx-auto max-w-7xl px-4 py-14 empty:hidden sm:px-6 md:py-20">
        <TripCatalog places={places} limit={3} />
      </div>
    </>
  );
}
