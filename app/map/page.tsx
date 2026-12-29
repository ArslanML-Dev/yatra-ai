// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { Suspense } from "react";
import type { Metadata } from "next";
import { getMapProvider, getPlaceProvider } from "@/lib/providers/provider-registry";
import { MapFromLink } from "@/features/map/components/MapFromLink";
import { Skeleton } from "@/components/ui/Skeleton";
import { PageHead } from "@/components/brand/PageHead";

export const metadata: Metadata = {
  title: "Map — Yatranama",
  description: "Every curated Lucknow place, on one interactive map.",
};

/** Built ahead of time, so the tab opens on the page itself. The browser reads what the link carries. */
export default async function MapPage() {
  const placeProvider = getPlaceProvider("lucknow");
  const mapProvider = getMapProvider();
  const places = await placeProvider.getAllPlaces("lucknow");
  const center = mapProvider.getDefaultCenter("lucknow");

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 md:py-14">
      <PageHead title="Lucknow, on the map" hi="नक्शा">
        Toggle a category to see just what you care about. Everything shown here has a curated, sourced location.
      </PageHead>
      <div className="mt-10">
        <Suspense fallback={<Skeleton className="h-[70vh] w-full" />}>
          <MapFromLink places={places} center={center} />
        </Suspense>
      </div>
    </div>
  );
}
