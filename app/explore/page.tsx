// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Metadata } from "next";
import Link from "next/link";
import type { PlaceCategory } from "@/types/place";
import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { selectRepresentativePlace } from "@/lib/data/select-representative-place";
import { CategoryCard } from "@/features/places/discovery/CategoryCard";
import { CityIntro } from "@/features/explore/CityIntro";
import { LUCKNOW_REEL } from "@/features/explore/lucknow-reel";

export const metadata: Metadata = {
  title: "Explore Lucknow — Yatra AI",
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
  { value: "Awadhi", label: "cuisine, slow-cooked dum style" },
  { value: "Chikankari", label: "hand embroidery, famous worldwide" },
];

export default async function ExplorePage() {
  const places = await getPlaceProvider("lucknow").getAllPlaces("lucknow");

  return (
    <>
      <CityIntro scenes={LUCKNOW_REEL} city="Lucknow" tagline="The City of Nawabs: grand monuments, legendary food and a famous old-world courtesy." />
    <div className="mx-auto max-w-6xl px-6 py-16">
      <section aria-labelledby="about-city" className="grid grid-cols-1 gap-10 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <p className="text-sm font-bold uppercase tracking-widest text-saffron-600">About the city</p>
          <h2 id="about-city" className="mt-3 font-display text-[clamp(2rem,6vw,3.25rem)] leading-[1.08] text-navy-900">
            &ldquo;Muskuraiye, aap Lucknow mein hain.&rdquo;
          </h2>
          <p className="mt-2 text-ink-soft">Smile, you are in Lucknow.</p>
          <div className="mt-6 flex flex-col gap-5 text-lg leading-relaxed text-ink">
            <p>
              <strong className="font-semibold text-navy-900">Lucknow is the capital of Uttar Pradesh</strong> and was once the
              seat of the Nawabs of Awadh. They left behind domed imambaras, grand gateways and a culture of
              politeness the city still calls <em>tehzeeb</em>.
            </p>
            <p>
              Come for the <strong className="font-semibold text-navy-900">food</strong>: melt-in-the-mouth galouti kebabs,
              fragrant biryani, basket chaat and morning puri-kachori. Stay for the <strong className="font-semibold text-navy-900">old city</strong> lanes of
              Chowk and Aminabad, delicate <strong className="font-semibold text-navy-900">chikankari</strong> embroidery, and quiet evenings by the Gomti river.
            </p>
            <p>
              Best time to visit: <strong className="font-semibold text-navy-900">October to March</strong>, when days are mild and evenings are cool.
            </p>
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-3 self-start">
          {FACTS.map((f) => (
            <div key={f.label} className="rounded-2xl border border-sandstone-200 bg-white p-5">
              <dt className="sr-only">{f.label}</dt>
              <dd className="font-display text-3xl text-saffron-600">{f.value}</dd>
              <dd className="mt-1 text-sm text-ink-soft">{f.label}</dd>
            </div>
          ))}
        </dl>
      </section>

      <p className="mt-20 text-sm font-bold uppercase tracking-widest text-saffron-600">
        Explore
      </p>
      <h2 className="mt-3 max-w-2xl font-display text-[clamp(2rem,6vw,2.75rem)] leading-[1.05] text-navy-900">
        Pick what you love
      </h2>
      <p className="mt-4 max-w-xl text-lg text-ink-soft">
        Monuments, food, markets, parks, riverfront evenings and culture, grouped the way you&rsquo;d actually plan a day.
      </p>
      <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {CATEGORIES.map((category) => (
          <CategoryCard key={category} category={category} place={selectRepresentativePlace(places, category)} />
        ))}
        <Link
          href="/kids"
          className="group relative flex h-72 flex-col justify-end overflow-hidden rounded-2xl border-2 border-sandstone-300/80 bg-gradient-to-br from-gulabi-500 to-brick-700 p-6 shadow-soft transition-[box-shadow,border-color] hover:border-saffron-500 hover:shadow-lift"
        >
          <span aria-hidden="true" className="absolute right-6 top-6 text-6xl">🎡</span>
          <h3 className="font-display text-2xl leading-tight text-[#fff8ec]">Kids &amp; family</h3>
          <p className="mt-2 text-[0.95rem] font-medium leading-6 text-[#fff8ec]">Water parks, pools, amusement parks, play zones and the zoo.</p>
          <span className="mt-3 inline-flex items-center text-sm font-medium text-gold-400 transition-transform group-hover:translate-x-1">Explore →</span>
        </Link>
      </div>
    </div>
    </>
  );
}
