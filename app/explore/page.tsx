// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Metadata } from "next";
import Link from "next/link";
import type { PlaceCategory } from "@/types/place";
import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { selectRepresentativePlace } from "@/lib/data/select-representative-place";
import { CategoryCard } from "@/features/places/discovery/CategoryCard";
import { CityIntro } from "@/features/explore/CityIntro";
import { LUCKNOW_REEL } from "@/features/explore/lucknow-reel";
import { Niche } from "@/components/world/Niche";

export const metadata: Metadata = {
  title: "Explore Lucknow — Yatranama",
  description: "Heritage, food, shopping, parks and more, organized by category.",
};

const CATEGORIES: PlaceCategory[] = [
  "heritage",
  "food",
  "shopping",
  "parks",
  "riverfront_evening",
  "culture",
  "transport",
];

const FACTS = [
  { value: "1775", label: "the year it became the Nawabs' capital" },
  { value: "21", label: "metro stations" },
  { value: "UNESCO", label: "Creative City of Gastronomy since 2025" },
  { value: "Chikan", label: "chikankari hand embroidery, famous worldwide" },
];

const MAKERS = [
  { name: "Chikan", line: "White thread on soft cotton, stitched by women across the old city.", photo: "/lucknow/chikan-drying.webp", href: "/explore/shopping#makers" },
  { name: "Attar", line: "Perfume oil without alcohol, sold by the drop around Chowk.", photo: "/lucknow/attar-shop.webp", href: "/explore/shopping#makers" },
  { name: "Avadh Shilpgram", line: "A craft village where makers run their own stalls.", photo: "/places/avadh-shilpgram.webp", href: "/place/avadh-shilpgram" },
];

export default async function ExplorePage() {
  const places = await getPlaceProvider("lucknow").getAllPlaces("lucknow");

  return (
    <>
      <CityIntro scenes={LUCKNOW_REEL} city="Lucknow" tagline="The City of Nawabs: grand monuments, legendary food and a famous old-world courtesy." />
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 md:py-20">
        <section aria-labelledby="about-city" className="text-center">
          <h2 id="about-city" className="section-title">&ldquo;Muskuraiye, aap Lucknow mein hain.&rdquo;</h2>
          <p className="mt-2 text-lg text-ink-soft">Smile, you are in Lucknow.</p>
          <p className="mx-auto mt-6 max-w-2xl text-xl leading-relaxed text-ink">
            The Nawabs of Awadh left domed halls, tall gateways and a politeness the city still calls <em>tehzeeb</em>. Come between October and March, when the days are mild.
          </p>
          <dl className="fact-row mx-auto mt-10 max-w-5xl">
            {FACTS.map((f) => (
              <div key={f.label}>
                <dt className="sr-only">{f.label}</dt>
                <dd className="font-display text-3xl text-navy-900">{f.value}</dd>
                <dd className="mt-1 text-base text-ink-soft">{f.label}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="ways-in" className="mt-20 md:mt-28">
          <h2 id="ways-in" className="section-title mb-10">Pick what you love</h2>
          <div className="niche-wall">
            {CATEGORIES.map((category) => (
              <CategoryCard key={category} category={category} place={selectRepresentativePlace(places, category)} />
            ))}
            <Link href="/kids" className="group block">
              <Niche>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/places/indira-gandhi-planetarium.webp" alt="" loading="lazy" />
              </Niche>
              <span lang="hi" className="mt-4 block text-lg leading-tight text-saffron-600">बच्चे</span>
              <h3 className="mt-1 text-[1.45rem] leading-tight text-navy-900 underline-offset-4 group-hover:underline sm:text-[1.65rem]">Kids &amp; family</h3>
              <p className="mt-1.5 hidden text-base leading-snug text-ink-soft sm:block">Water parks, play zones, the zoo and a planetarium.</p>
            </Link>
          </div>
        </section>

        <section aria-labelledby="makers" className="mt-20 md:mt-28">
          <h2 id="makers" className="section-title">Made here, by hand</h2>
          <p className="mx-auto mt-3 max-w-xl text-center text-lg text-ink-soft">Buy from the people who make it, and more of what you pay stays with them.</p>
          <ul className="mx-auto mt-10 grid max-w-5xl grid-cols-1 gap-10 sm:grid-cols-3 sm:gap-7">
            {MAKERS.map((m) => (
              <li key={m.name} className="text-center">
                <Link href={m.href} className="group block">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.photo} alt="" loading="lazy" className="mx-auto aspect-[4/3] w-full rounded-md object-cover sm:aspect-[5/6]" />
                  <h3 className="mt-4 text-[1.65rem] leading-tight text-navy-900 underline-offset-4 group-hover:underline">{m.name}</h3>
                  <p className="mt-1.5 text-base leading-snug text-ink-soft">{m.line}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <Link href="/picks" className="group mx-auto mt-20 block max-w-5xl border-y-2 border-navy-900 py-8 text-center md:mt-28">
          <h2 className="section-title underline-offset-4 group-hover:underline">Traveller picks</h2>
          <p className="mx-auto mt-3 max-w-xl text-lg text-ink-soft">Small shops, stalls and stays that travellers liked and added themselves. See them, or add yours.</p>
        </Link>
      </div>
    </>
  );
}
