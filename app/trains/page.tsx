// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Metadata } from "next";
import { PageHead } from "@/components/brand/PageHead";
import { TrainsClient } from "@/features/transport/trains/TrainsClient";

export const metadata: Metadata = {
  title: "Trains — Yatra AI",
  description: "Find trains between stations, see every stop, and follow your train by GPS with an alarm before your station.",
};

export default function TrainsPage() {
  return (
    <div className="mx-auto max-w-5xl px-6 py-8 md:py-14">
      <PageHead title="Where is my train?" hi="मेरी रेल कहाँ है?">
        Find a train and see every stop. On board, your phone shows the next station and wakes you before yours, even without internet.
      </PageHead>
      <TrainsClient />
    </div>
  );
}
