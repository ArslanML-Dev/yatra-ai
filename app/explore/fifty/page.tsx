// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/brand/PageHead";
import { PlaceImage } from "@/features/places/components/PlaceImage";
import { FounderMap } from "@/features/places/components/FounderMap";
import { FOUNDER_FIFTY } from "@/lib/data/founder-fifty";
import { readFounderList } from "@/lib/db/founder-db";
import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { formatCategoryLabel } from "@/lib/utils/format";

export const metadata: Metadata = {
  title: "Fifty places in Lucknow — Yatranama",
  description: "Craft lanes, family kitchens, imambaras and river ghats: the fifty places Yatranama starts from in Lucknow, on one map.",
};

export default async function FiftyPage() {
  const [all, founder] = await Promise.all([getPlaceProvider("lucknow").getAllPlaces("lucknow"), readFounderList()]);
  const byId = new Map(all.map((p) => [p.id, p]));
  const places = FOUNDER_FIFTY.flatMap((id) => byId.get(id) ?? []);
  const seen = new Set(founder.places);
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageHead title="Fifty places in Lucknow" hi="लखनऊ की पचास जगहें">
        Craft lanes and family kitchens before the famous gates. Every one has a source. “Founder-Verified” means Arslan has been there and checked it himself.
      </PageHead>
      <div className="mt-8"><FounderMap pins={places.map((p) => ({ ...p.coordinates, name: p.name, href: `/place/${p.id}` }))} /></div>
      <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-5">
        {places.map((p) => (
          <li key={p.id}>
            <Link href={`/place/${p.id}`} className="group block">
              <div className="relative aspect-[4/3] overflow-hidden rounded-xl"><PlaceImage place={p} sizes="(min-width: 1024px) 15rem, 45vw" iconSize="sm" className="object-cover" /></div>
              <h2 className="mt-2 break-words text-xl leading-tight text-navy-900 underline-offset-4 group-hover:underline">{p.name}</h2>
              <p className="mt-1 text-ink-soft">{formatCategoryLabel(p.category)}. {seen.has(p.id) && !founder.retired ? <strong className="text-navy-900">Founder-Verified</strong> : "Checked against sources"}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
