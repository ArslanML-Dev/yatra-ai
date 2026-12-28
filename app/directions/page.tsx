// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { Suspense } from "react";
import type { Metadata } from "next";
import { LUCKNOW_METRO_RED_LINE } from "@/lib/data/metro-stations.lucknow";
import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { DirectionsFromLink } from "@/features/transport/directions/DirectionsFromLink";
import { DirectionsView } from "@/features/transport/directions/DirectionsView";
import type { Spot } from "@/features/transport/directions/SpotField";

export const metadata: Metadata = {
  title: "Route map — Yatranama",
  description: "Find the way between any two places in India and navigate live. In Lucknow, compare road, metro and walking with fair fares.",
  robots: { index: false },
};

/** Built ahead of time, so the tab opens on the page itself. The browser reads what the link carries. */
export default async function DirectionsPage() {
  const places = await getPlaceProvider("lucknow").getAllPlaces("lucknow");
  const spots: Spot[] = [
    ...places.map((p) => ({ name: p.name, coordinates: p.coordinates })),
    ...LUCKNOW_METRO_RED_LINE.map((s) => ({ name: `${s.name} metro station`, coordinates: { lat: s.lat, lng: s.lng } })),
  ];
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 md:py-10">
      <span hidden data-world="travel" />
      <Suspense fallback={<DirectionsView to={null} from={null} mode="drive" spots={spots} />}>
        <DirectionsFromLink spots={spots} />
      </Suspense>
    </div>
  );
}
