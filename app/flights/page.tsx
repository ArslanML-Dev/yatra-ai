// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Metadata } from "next";
import { WorldHead } from "@/components/world/WorldHead";
import { FlightsClient } from "@/features/transport/flights/FlightsClient";

export const metadata: Metadata = {
  title: "Flights — Yatra AI",
  description: "See where a flight is right now, how far it has to go, and which planes are near an airport.",
};

export default function FlightsPage() {
  return (
    <>
      <WorldHead world="travel" title="Where is my flight?" hi="मेरी उड़ान कहाँ है?">
        Type the number on the ticket to see the plane on the map, its height and speed, and how far it has to go.
      </WorldHead>
      <div className="mx-auto max-w-5xl px-6 py-8 md:py-14">
        <FlightsClient />
      </div>
    </>
  );
}
