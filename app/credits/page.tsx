// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Metadata } from "next";
import Link from "next/link";
import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { PageHead } from "@/components/brand/PageHead";

export const metadata: Metadata = {
  title: "Photo credits — Yatra AI",
  description: "Where every photo on Yatra AI comes from, and its licence.",
};

/** Lists every place photo with its source and licence (CC BY-SA needs this). */
export default async function CreditsPage() {
  const places = await getPlaceProvider("lucknow").getAllPlaces("lucknow");
  const rows = places.flatMap((p) => p.images.map((img) => ({ place: p, img })));
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <PageHead title="Photo credits" hi="तस्वीरें">
        Place photos come from Wikimedia Commons under free licences (mostly CC BY-SA). Each one links to its file page, which names the photographer and the exact licence. Maps use OpenStreetMap data (ODbL).
      </PageHead>
      <p className="mt-6 text-ink-soft">
        Train routes and station positions: DataMeet&rsquo;s Indian Railways data (CC0, collected in 2016). Live train details: RailRadar. Airports: OurAirports (public domain). Usual flight routes: Virtual Radar Server standing data (CC0). Live aircraft: adsb.lol contributors (ODbL).
      </p>
      <ul className="mt-8 flex flex-col divide-y divide-sandstone-300/60">
        {rows.map(({ place, img }) => (
          <li key={img.url} className="py-3 text-sm">
            <Link href={`/place/${place.id}`} className="font-medium text-navy-900 hover:underline">
              {place.name}
            </Link>
            <span className="text-ink-soft">
              {" "}
              · {img.alt} ·{" "}
              {img.sourceUrl ? (
                <a href={img.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-saffron-600 hover:underline">
                  {img.source}
                </a>
              ) : (
                img.source
              )}
              {img.license ? `, ${img.license}` : ""}
            </span>
          </li>
        ))}
      </ul>
    </article>
  );
}
