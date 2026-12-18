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
  const sights = places.filter((p) => p.category !== "food" && p.category !== "transport");

  return (
    <div className="mx-auto max-w-6xl px-6 py-16">
      <p className="text-sm font-semibold uppercase tracking-widest text-saffron-600">Stay</p>
      <h1 className="mt-3 font-display text-[clamp(2.25rem,7vw,3.25rem)] leading-[1.05] text-navy-900">Find the right place to stay</h1>
      <p className="mt-4 max-w-2xl text-lg text-ink-soft">
        Choose the sights you want to see and we&rsquo;ll point you to the best area. Pick a hotel, check live prices for your dates, and your plan starts from your door.
      </p>
      <div className="mt-10">
        <HotelFinder sights={sights} />
      </div>
    </div>
  );
}
