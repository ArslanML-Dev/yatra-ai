// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Metadata } from "next";
import { EssentialsExplorer } from "@/features/essentials/components/EssentialsExplorer";
import Link from "next/link";
import { ESSENTIAL_CATEGORIES, type EssentialCategory } from "@/types/essentials";

export const metadata: Metadata = {
  title: "Nearby Essentials — Yatra AI",
  description: "Hospitals, pharmacies, grocery stores, food, ATMs and police stations near you, on an open map.",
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
        Hospitals, medical stores, grocery, food, ATMs and police near you or where you&rsquo;re
        staying, on an open OpenStreetMap map.
      </p>
      <Link
        href="/sos"
        className="mt-6 flex min-h-12 items-center justify-between gap-3 rounded-2xl bg-red-600 px-5 py-3 font-semibold text-white"
      >
        <span>In trouble? Open SOS: call 112, share your location</span>
        <span aria-hidden="true">→</span>
      </Link>
      <div className="mt-10">
        <EssentialsExplorer key={initialCategories?.[0] ?? "all"} initialCategories={initialCategories} />
      </div>
    </div>
  );
}
