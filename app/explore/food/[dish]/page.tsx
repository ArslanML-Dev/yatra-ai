// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { dishHref, getDish, getDishes } from "@/lib/data/dishes";
import { cityRows } from "@/lib/data/city-places";
import { Niche } from "@/components/world/Niche";
import { CityList } from "@/features/places/components/CityList";
import { DishWall } from "@/features/places/components/DishWall";
import { MenuRow } from "@/features/places/components/MenuRow";
import { VegMark } from "@/features/places/components/VegMark";

const CITY = "lucknow";

type DishPageProps = { params: Promise<{ dish: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return getDishes(CITY).map((d) => ({ dish: d.slug }));
}

export async function generateMetadata({ params }: DishPageProps): Promise<Metadata> {
  const dish = getDish(CITY, (await params).dish);
  if (!dish) return {};
  return { title: `${dish.name} in Lucknow — Yatranama`, description: `${dish.note} How to order it and where to eat it.`, alternates: { canonical: dishHref(dish) } };
}

/** One dish: what it is, how to order it, and where to eat it. Nothing here sends the traveller to another map. */
export default async function DishPage({ params }: DishPageProps) {
  const dish = getDish(CITY, (await params).dish);
  if (!dish) notFound();
  const all = await getPlaceProvider(CITY).getAllPlaces(CITY);
  const places = dish.where.flatMap((id) => all.find((p) => p.id === id) ?? []);
  const more = dish.find ? cityRows(CITY, "eat", new RegExp(dish.find, "i")) : [];
  const next = getDishes(CITY).filter((d) => d.slug !== dish.slug && d.veg === dish.veg && d.kind === dish.kind).slice(0, 5);

  return (
    <div className="menu-page">
      <article className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 md:pt-12">
        <header className="mx-auto grid max-w-5xl items-center gap-8 text-center md:grid-cols-[minmax(0,22rem)_1fr] md:gap-16 md:text-left">
          <Niche className="mx-auto w-full max-w-[17rem] md:max-w-none">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={dish.photo} alt={dish.name} />
          </Niche>
          <div>
            <p lang="hi" className="text-2xl text-saffron-600">{dish.hi}</p>
            <h1 className="mt-1 text-[clamp(2.4rem,7vw,4.4rem)] leading-none text-navy-900">{dish.name}</h1>
            <p className="mt-4 flex items-center justify-center gap-2 text-lg text-ink-soft md:justify-start">
              <VegMark veg={dish.veg} /> {dish.veg ? "Vegetarian" : "Made with meat"}
            </p>
            <p className="mt-5 text-xl leading-snug text-ink">{dish.note}</p>
            <dl className="mt-7 grid gap-5 text-lg">
              <div>
                <dt className="font-semibold text-navy-900">How to have it</dt>
                <dd className="mt-1 text-ink">{dish.serve}</dd>
              </div>
              <div>
                <dt className="font-semibold text-navy-900">Best time</dt>
                <dd className="mt-1 text-ink">{dish.when}</dd>
              </div>
            </dl>
          </div>
        </header>

        <section aria-labelledby="where-title" className="mx-auto mt-16 max-w-3xl md:mt-24">
          <h2 id="where-title" className="section-title">Where to eat it</h2>
          <ul className="mt-6">
            {places.map((p) => <MenuRow key={p.id} place={p} />)}
          </ul>
        </section>

        {more.length > 0 && (
          <section aria-labelledby="more-title" className="mt-16 md:mt-24">
            <h2 id="more-title" className="section-title">Other kitchens to try</h2>
            <p className="mx-auto mt-3 max-w-xl text-center text-lg text-ink-soft">Their name or trade suggests they serve this or something close. Ask before you sit down.</p>
            <CityList city={CITY} list="eat" rows={more} />
          </section>
        )}

        {next.length > 0 && (
          <section aria-labelledby="next-title" className="mt-16 md:mt-24">
            <h2 id="next-title" className="section-title mb-8">Try next</h2>
            <DishWall dishes={next} />
          </section>
        )}
      </article>
    </div>
  );
}
