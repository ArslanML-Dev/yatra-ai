// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Metadata } from "next";
import { EssentialsExplorer } from "@/features/essentials/components/EssentialsExplorer";
import { ESSENTIAL_CATEGORIES, type EssentialCategory } from "@/types/essentials";

export const metadata: Metadata = {
  title: "Nearby Essentials — Yatra AI",
  description: "Malls, shops, groceries, medical stores, hospitals and gyms within 5 km of you or your hotel."
};

export default async function EssentialsPage({ searchParams }: PageProps<"/essentials">) {
  const { category } = await searchParams;
  const initialCategories = ESSENTIAL_CATEGORIES.includes(category as EssentialCategory)
    ? [category as EssentialCategory]
    : undefined;

  return (
    <div className="mx-auto max-w-6xl px-6 py-16">
      <p className="text-sm font-medium uppercase tracking-widest text-saffron-600">Nearby</p>
      <h1 className="mt-3 font-display text-[clamp(2.25rem,7vw,3rem)] leading-[1.05] text-navy-900">Nearby essentials</h1>
      <p className="mt-4 max-w-xl text-ink-soft">
        Malls, shops, groceries, medical stores, hospitals and gyms within 5 km of you or your
        hotel. Tap any pin for directions.
      </p>
      <div className="mt-10">
        <EssentialsExplorer key={initialCategories?.[0] ?? "all"} initialCategories={initialCategories} />
      </div>
    </div>
  );
}
