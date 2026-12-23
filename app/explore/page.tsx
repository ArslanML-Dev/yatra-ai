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
import { Icon } from "@/components/ui/Icon";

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
  { value: "Chikan", label: "chikankari hand embroidery, famous worldwide" },
];

export default async function ExplorePage() {
  const places = await getPlaceProvider("lucknow").getAllPlaces("lucknow");

  return (
    <>
      <CityIntro scenes={LUCKNOW_REEL} city="Lucknow" tagline="The City of Nawabs: grand monuments, legendary food and a famous old-world courtesy." />
    <div className="mx-auto max-w-7xl px-6 py-8 md:py-14">
      <section aria-labelledby="about-city" className="grid grid-cols-1 gap-10 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <h2 id="about-city" className="font-display text-[clamp(2rem,6vw,3.25rem)] leading-[1.08] text-navy-900">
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
            <div key={f.label} className="border-t-[6px] border-board bg-white p-5">
              <dt className="sr-only">{f.label}</dt>
              <dd className="font-display text-3xl text-navy-900">{f.value}</dd>
              <dd className="mt-1 text-sm text-ink-soft">{f.label}</dd>
            </div>
          ))}
        </dl>
      </section>

      <h2 className="mt-16 max-w-2xl font-display text-[clamp(2rem,6vw,2.75rem)] leading-[1.05] text-navy-900">
        Pick what you love
      </h2>
      <p className="mt-4 max-w-xl text-lg text-ink-soft">
        Monuments, food, markets, parks, riverfront evenings and culture, grouped the way you&rsquo;d actually plan a day.
      </p>
      <div className="mt-10 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {CATEGORIES.map((category) => (
          <CategoryCard key={category} category={category} place={selectRepresentativePlace(places, category)} />
        ))}
        <Link href="/kids" className="group block">
          <div className="grid aspect-[3/2] place-items-center rounded-xl bg-coach pb-8 text-white">
            <Icon name="wheel" className="h-24 w-24" />
          </div>
          <div className="name-board -mt-12 ml-4 px-5 py-3">
            <p lang="hi" className="text-lg leading-tight">बच्चे</p>
            <h3 className="text-2xl leading-none">Kids &amp; family</h3>
          </div>
          <p className="mt-3 pl-4 text-base leading-snug text-ink-soft underline-offset-4 group-hover:underline">Water parks, pools, amusement parks, play zones and the zoo.</p>
        </Link>
      </div>
    </div>
    </>
  );
}
