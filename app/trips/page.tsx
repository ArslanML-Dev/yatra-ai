// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Metadata } from "next";
import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { TripCatalog } from "@/features/itinerary/components/TripCatalog";
import { Button } from "@/components/ui/Button";
import { WorldHead } from "@/components/world/WorldHead";

export const metadata: Metadata = {
  title: "My Trips — Yatranama",
  description: "Every Lucknow trip you've planned on this device, ready to open again.",
};

export default async function TripsPage() {
  const places = await getPlaceProvider("lucknow").getTripPlaces("lucknow");
  return (
    <>
      <WorldHead world="trip" title="My trips" hi="मेरी यात्राएँ" />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 md:py-14">
        <Button href="/plan">New trip</Button>
        <div className="mt-8">
          <TripCatalog places={places} />
        </div>
      </div>
    </>
  );
}
