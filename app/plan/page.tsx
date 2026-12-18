// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Metadata } from "next";
import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { PlannerForm } from "@/features/planner/components/PlannerForm";

export const metadata: Metadata = {
  title: "Plan My Lucknow Trip — Yatra AI",
  description: "Tell us how you want to travel, and we'll build a day-wise Lucknow itinerary.",
};

export default async function PlanPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const q = (await searchParams).q;
  const initialText = (Array.isArray(q) ? q[0] : q)?.slice(0, 1000);
  const provider = getPlaceProvider("lucknow");
  const places = await provider.getAllPlaces("lucknow");

  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <p className="text-sm font-medium uppercase tracking-widest text-saffron-600">
        Plan my trip
      </p>
      <h1 className="mt-3 font-display text-[clamp(2.25rem,7vw,3rem)] leading-[1.05] text-navy-900">
        Tell us how you want to travel
      </h1>
      <p className="mt-4 text-ink-soft">
        Write it in your own words, or use the form below. Either way, you can adjust
        everything before we generate your plan.
      </p>
      <div className="mt-10">
        <PlannerForm places={places} initialText={initialText} />
      </div>
    </div>
  );
}
