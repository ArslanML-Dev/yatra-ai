// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Metadata } from "next";
import Link from "next/link";
import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { LUCKNOW_DISHES } from "@/lib/data/lucknow-dishes";
import { PageHead } from "@/components/brand/PageHead";

export const metadata: Metadata = {
  title: "Photo credits — Yatranama",
  description: "Where every photo on Yatranama comes from, and its licence.",
};

/** Photos stored with the site for the homepage. All are resized; `change` says what else was done. */
const HOME_PHOTOS: { file: string; by?: string; license: string; change?: string }[] = [
  { file: "Charbagh Railway Station, Lucknow.jpg", by: "Mohit (Mohitextreme)", license: "CC BY-SA 4.0", change: "cropped and toned for the Trains page" },
  { file: "Terminal-2, Lucknow International airport.jpg", by: "ahmedfaizy", license: "CC BY-SA 2.0", change: "cropped and toned for the Flights page" },
  { file: "Harzratganj Market, Lucknow.jpg", by: "Mohit (Mohitextreme)", license: "CC BY-SA 4.0", change: "cropped and toned for the Rides page" },
  { file: "Rumi Darwaza at Night.JPG", by: "Kthankbye", license: "CC BY-SA 4.0", change: "a second copy has the sky cut out" },
  { file: "Rumi Darwaza Evening beauty.jpg", by: "AJ12119", license: "CC BY-SA 4.0" },
  { file: "Lucknowi Mutton Matka Dum Biriyani.jpg", by: "Kalesh", license: "CC BY-SA 4.0" },
  { file: "Malai pan.JPG", by: "Pranaykuma12", license: "CC BY-SA 4.0" },
  { file: "Woman's Wrapped Garment (Sari) LACMA M.83.105.27 (19 of 21).jpg", by: "Los Angeles County Museum of Art", license: "Public domain", change: "tinted indigo in dark mode" },
  { file: "Attar shop in the street of Lucknow.jpg", license: "CC BY-SA 4.0", change: "cropped" },
  { file: "Lucknowy Chikan embroidery before making its market appearance - Flickr - Dr. Santulan Mahanta.jpg", by: "Dr. Santulan Mahanta", license: "CC BY 2.0", change: "cropped" },
  { file: "Gomti Riverfront, Lucknow, India.jpg", by: "Nvsamit", license: "CC BY-SA 4.0" },
];

/** Lists every place photo with its source and licence (CC BY-SA needs this). */
export default async function CreditsPage() {
  const places = await getPlaceProvider("lucknow").getTripPlaces("lucknow");
  const rows = places.flatMap((p) => p.images.map((img) => ({ place: p, img })));
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <PageHead title="Photo credits" hi="तस्वीरें">
        Place photos come from Wikimedia Commons under free licences (mostly CC BY-SA). Each one links to its file page, which names the photographer and the exact licence. Maps use OpenStreetMap data (ODbL). The long lists of kitchens and shops come from Overture Maps places (CDLA-Permissive-2.0, Apache-2.0 and CC0).
      </PageHead>
      <p className="mt-6 text-ink-soft">
        Train routes and station positions: DataMeet&rsquo;s Indian Railways data (CC0, collected in 2016). Live train details: RailRadar. Airports: OurAirports (public domain). Usual flight routes: Virtual Radar Server standing data (CC0). Live aircraft: adsb.lol contributors (ODbL).
      </p>
      <h2 className="mt-10 text-2xl text-navy-900">On the homepage and Explore</h2>
      <ul className="long-list mt-2 flex flex-col divide-y divide-sandstone-300/60">
        {HOME_PHOTOS.map((p) => (
          <li key={p.file} className="py-3 text-sm text-ink-soft">
            <a href={`https://commons.wikimedia.org/wiki/File:${encodeURIComponent(p.file.replaceAll(" ", "_"))}`} target="_blank" rel="noopener noreferrer" className="text-saffron-600 hover:underline">
              {p.file.replace(/\.jpe?g$/i, "")}
            </a>{" "}
            {p.by ? `by ${p.by}, ` : ""}{p.license}{p.change ? `; ${p.change}` : ""}
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-ink-soft">The Urdu lettering is drawn from Gulzar by Borna Izadpanah (SIL Open Font License).</p>
      <h2 className="mt-10 text-2xl text-navy-900">Dishes</h2>
      <ul className="long-list mt-2 flex flex-col divide-y divide-sandstone-300/60">
        {LUCKNOW_DISHES.flatMap((d) => (d.credit ? [{ name: d.name, ...d.credit }] : [])).map((d) => (
          <li key={d.file} className="py-3 text-sm text-ink-soft">
            {d.name}:{" "}
            <a href={`https://commons.wikimedia.org/wiki/File:${encodeURIComponent(d.file.replaceAll(" ", "_"))}`} target="_blank" rel="noopener noreferrer" className="text-saffron-600 hover:underline">
              {d.file.replace(/\.jpe?g$/i, "")}
            </a>
            , {d.license}, cropped
          </li>
        ))}
      </ul>
      <h2 className="mt-10 text-2xl text-navy-900">Places</h2>
      <ul className="long-list mt-2 flex flex-col divide-y divide-sandstone-300/60">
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
