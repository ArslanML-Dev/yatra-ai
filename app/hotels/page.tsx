// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Metadata } from "next";
import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { HotelFinder } from "@/features/hotels/components/HotelFinder";
import { PicksStrip } from "@/features/picks/components/PicksStrip";
import { WorldHead } from "@/components/world/WorldHead";

export const metadata: Metadata = {
  title: "Hotels in Lucknow — Yatranama",
  description: "Find where to stay in Lucknow by area or near the monuments you want to see, with typical prices and live rates for your dates.",
};

export default async function HotelsPage() {
  const places = await getPlaceProvider("lucknow").getAllPlaces("lucknow");

  return (
    <>
      <WorldHead world="stay" title="Where to stay" hi="ठहरने की जगह">
        Yatranama picks a hotel near the places in your plan. Keep it, swap it, or look around by area and check live prices for your dates.
      </WorldHead>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 md:py-14">
        <div>
          <HotelFinder places={places} />
        </div>
      </div>
      <PicksStrip kind="stay" />
    </>
  );
}
