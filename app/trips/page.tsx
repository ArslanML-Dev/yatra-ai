// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Metadata } from "next";
import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { TripCatalog } from "@/features/itinerary/components/TripCatalog";
import { Button } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "My Trips — Yatra AI",
  description: "Every Lucknow trip you've planned on this device, ready to open again.",
};

export default async function TripsPage() {
  const places = await getPlaceProvider("lucknow").getAllPlaces("lucknow");
  return (
    <div className="mx-auto max-w-6xl px-6 py-10 md:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-[clamp(2.25rem,7vw,3rem)] leading-[1.05] text-navy-900">My trips</h1>
        <Button href="/plan">New trip</Button>
      </div>
      <div className="mt-8">
        <TripCatalog places={places} />
      </div>
    </div>
  );
}
