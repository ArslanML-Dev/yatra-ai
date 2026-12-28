// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { Suspense } from "react";
import type { Metadata } from "next";
import { EssentialsExplorer } from "@/features/essentials/components/EssentialsExplorer";
import { EssentialsFromLink } from "@/features/essentials/components/EssentialsFromLink";

export const metadata: Metadata = {
  title: "Nearby Essentials — Yatranama",
  description: "Malls, shops, groceries, medical stores, hospitals and gyms within 5 km of you or your hotel."
};

/** Built ahead of time, so the tab opens on the page itself. The browser reads what the link carries. */
export default function EssentialsPage() {
  return (
    <div data-world="nearby" className="nearby-page mx-auto max-w-[90rem] px-4 py-8 sm:px-6 md:py-12">
      <p lang="hi" className="text-xl text-saffron-600 sm:text-2xl">आस-पास</p>
      <h1 className="mt-1 text-[clamp(2.2rem,5vw,3.6rem)] leading-[1.04] text-navy-900">What are you looking for?</h1>
      <p className="mb-6 mt-3 text-lg text-ink-soft">Pick one. We show the nearest to where you are, or to your hotel.</p>
      <Suspense fallback={<EssentialsExplorer />}>
        <EssentialsFromLink />
      </Suspense>
    </div>
  );
}
