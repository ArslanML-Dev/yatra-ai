// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { Suspense } from "react";
import type { Metadata } from "next";
import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { PlannerForm } from "@/features/planner/components/PlannerForm";
import { PlannerFromLink } from "@/features/planner/components/PlannerFromLink";
import { TripCatalog } from "@/features/itinerary/components/TripCatalog";

export const metadata: Metadata = {
  title: "Plan My Lucknow Trip — Yatranama",
  description: "Tell us how much time you have, your mood, food and budget. Get a Lucknow plan that fits.",
};

/** Built ahead of time, so the tab opens on the page itself. The browser reads what the link carries. */
export default async function PlanPage() {
  const provider = getPlaceProvider("lucknow");
  const places = await provider.getTripPlaces("lucknow");

  return (
    <>
      <Suspense fallback={<PlannerForm places={places} />}>
        <PlannerFromLink places={places} />
      </Suspense>
      <div className="mx-auto max-w-7xl px-4 py-14 empty:hidden sm:px-6 md:py-20">
        <TripCatalog places={places} limit={3} />
      </div>
    </>
  );
}
