// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Metadata } from "next";
import { WorldHead } from "@/components/world/WorldHead";
import { AfterLanding } from "@/features/transport/flights/AfterLanding";
import { FlightsClient } from "@/features/transport/flights/FlightsClient";

export const metadata: Metadata = {
  title: "Flights — Yatranama",
  description: "Direct flights to and from Lucknow, where your flight is right now, and how to get from the airport into the city.",
};

export default function FlightsPage() {
  return (
    <>
      <WorldHead world="travel" title="Fly to Lucknow" hi="लखनऊ की उड़ानें" view="/lucknow/view-airport.webp">
        Find a direct flight, follow it on the map, and know what to do when you land.
      </WorldHead>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 md:py-14">
        <FlightsClient landing={<AfterLanding />} />
      </div>
    </>
  );
}
