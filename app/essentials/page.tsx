// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Metadata } from "next";
import { EssentialsExplorer } from "@/features/essentials/components/EssentialsExplorer";
import { ESSENTIAL_CATEGORIES, type EssentialCategory } from "@/types/essentials";
import { PageHead } from "@/components/brand/PageHead";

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
    <div className="mx-auto max-w-6xl px-6 py-8 md:py-14">
      <PageHead title="Nearby essentials" hi="आस-पास">
        Malls, shops, groceries, medical stores, hospitals and gyms within 5 km of you or your hotel. Tap any pin for directions.
      </PageHead>
      <div className="mt-10">
        <EssentialsExplorer key={initialCategories?.[0] ?? "all"} initialCategories={initialCategories} />
      </div>
    </div>
  );
}
