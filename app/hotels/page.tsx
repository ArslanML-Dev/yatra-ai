// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Metadata } from "next";
import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { HotelFinder } from "@/features/hotels/components/HotelFinder";

export const metadata: Metadata = {
  title: "Hotels in Lucknow — Yatra AI",
  description: "Find where to stay in Lucknow by area or near the monuments you want to see, with typical prices and live rates for your dates.",
};

export default async function HotelsPage() {
  const places = await getPlaceProvider("lucknow").getAllPlaces("lucknow");

  return (
    <div className="mx-auto max-w-6xl px-6 py-8 md:py-14">
      <h1 className="font-display text-[clamp(2.25rem,7vw,3.25rem)] leading-[1.05] text-navy-900">Where to stay</h1>
      <p className="mt-4 max-w-2xl text-lg text-ink-soft">
        Yatra picks a hotel near the places in your plan. Keep it, swap it, or look around by area and check live prices for your dates.
      </p>
      <div className="mt-10">
        <HotelFinder places={places} />
      </div>
    </div>
  );
}
