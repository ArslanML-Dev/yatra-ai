// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Metadata } from "next";
import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { PlaceCard } from "@/features/places/components/PlaceCard";
import { KidsNearby } from "@/features/kids/KidsNearby";

export const metadata: Metadata = {
  title: "Lucknow with kids — Yatra AI",
  description: "Water parks, swimming pools, amusement parks, play zones, the zoo and family-friendly sights in Lucknow.",
};

const TIPS = [
  "Go early: mornings are cooler and queues are shorter, especially at the zoo and water parks.",
  "Carry water, a cap and sunscreen from March to October; Lucknow summers pass 40°C.",
  "Water parks and pools usually ask for proper swimwear and may close for maintenance in winter. Call ahead.",
  "Malls (Lulu, Phoenix Palassio) have indoor play zones: a good plan for a rainy or very hot afternoon.",
  "With small kids or heavy bags, take a cab rather than an auto.",
];

/** Lucknow for families: curated kid-friendly sights plus every pool, water park and play zone on the map. */
export default async function KidsPage() {
  const all = await getPlaceProvider("lucknow").getAllPlaces("lucknow");
  const family = all.filter((p) => p.tags.includes("kids") || p.tags.includes("family-friendly"));

  return (
    <div className="mx-auto max-w-6xl px-6 py-16">
      <p className="text-sm font-semibold uppercase tracking-widest text-saffron-600">Kids &amp; family</p>
      <h1 className="mt-3 font-display text-[clamp(2.25rem,7vw,3.25rem)] leading-[1.05] text-navy-900">Lucknow with kids</h1>
      <p className="mt-4 max-w-2xl text-lg text-ink-soft">
        Places children enjoy and parents can relax in: the zoo, big parks and malls, plus every water park, swimming pool and play zone on the map.
      </p>

      <section aria-labelledby="family-sights" className="mt-12">
        <h2 id="family-sights" className="font-display text-h3 text-navy-900">Family-friendly sights</h2>
        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {family.map((p) => (
            <PlaceCard key={p.id} place={p} />
          ))}
        </div>
      </section>

      <KidsNearby />

      <section aria-labelledby="kids-tips" className="mt-14 rounded-2xl bg-navy-900 p-6 text-ivory">
        <h2 id="kids-tips" className="font-display text-h4">Tips for parents</h2>
        <ul className="mt-3 grid grid-cols-1 gap-2 text-ivory/90 sm:grid-cols-2">
          {TIPS.map((t) => (
            <li key={t} className="flex gap-2">
              <span aria-hidden="true" className="text-saffron-400">✓</span>
              {t}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
