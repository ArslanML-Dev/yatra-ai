// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Metadata } from "next";
import { EssentialsExplorer } from "@/features/essentials/components/EssentialsExplorer";
import { ESSENTIAL_CATEGORIES } from "@/types/essentials";

export const metadata: Metadata = {
  title: "Nearby Essentials — Yatra AI",
  description: "Malls, shops, groceries, medical stores, hospitals and gyms within 5 km of you or your hotel."
};

export default async function EssentialsPage({ searchParams }: PageProps<"/essentials">) {
  const { category } = await searchParams;
  const initialCategory = ESSENTIAL_CATEGORIES.find((c) => c === category);

  return (
    <div data-world="nearby" className="nearby-page mx-auto max-w-[90rem] px-4 py-8 sm:px-6 md:py-12">
      <p lang="hi" className="text-xl text-saffron-600 sm:text-2xl">आस-पास</p>
      <h1 className="mt-1 text-[clamp(2.2rem,5vw,3.6rem)] leading-[1.04] text-navy-900">What are you looking for?</h1>
      <p className="mb-6 mt-3 text-lg text-ink-soft">Pick one. We show the nearest to where you are, or to your hotel.</p>
      <EssentialsExplorer key={initialCategory ?? "none"} initialCategory={initialCategory} />
    </div>
  );
}
