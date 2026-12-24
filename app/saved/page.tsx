// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Metadata } from "next";
import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { SavedPlacesList } from "@/features/places/components/SavedPlacesList";
import { WorldHead } from "@/components/world/WorldHead";

export const metadata: Metadata = {
  title: "Saved places — Yatra AI",
  description: "Places you've saved while exploring Lucknow.",
};

export default async function SavedPlacesPage() {
  const provider = getPlaceProvider("lucknow");
  const allPlaces = await provider.getTripPlaces("lucknow");

  return (
    <>
      <WorldHead world="trip" title="Your saved places" hi="सहेजी जगहें">
        Stored on this device, the same way your travel preferences are. No account needed.
      </WorldHead>
      <div className="mx-auto max-w-6xl px-6 py-8 md:py-14">
        <div>
          <SavedPlacesList allPlaces={allPlaces} />
        </div>
      </div>
    </>
  );
}
