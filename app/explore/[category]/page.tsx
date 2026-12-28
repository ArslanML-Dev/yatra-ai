// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { notFound } from "next/navigation";
import type { Metadata } from "next";
import type { PlaceCategory } from "@/types/place";
import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { scenePhotos } from "@/lib/data/select-representative-place";
import { formatCategoryLabel } from "@/lib/utils/format";
import { MarketGuide } from "@/features/places/components/MarketGuide";
import { CategoryPlaces } from "@/features/places/components/CategoryPlaces";
import { CityList } from "@/features/places/components/CityList";
import { FoodMenu } from "@/features/places/components/FoodMenu";
import { getDishes } from "@/lib/data/dishes";
import { readLoves } from "@/lib/db/picks-db";
import { lovedFirst } from "@/features/places/loves";
import { PicksStrip } from "@/features/picks/components/PicksStrip";
import { EmptyState } from "@/components/ui/EmptyState";
import { CATEGORY_HINDI } from "@/lib/data/category-hindi";
import { WorldHead } from "@/components/world/WorldHead";
import { TableAtThisHour } from "@/features/places/components/TableAtThisHour";
import { Echoes } from "@/features/places/components/Echoes";
import { CultureNotes } from "@/components/culture/CultureNotes";
import { CATEGORY_WORLD } from "@/lib/theme/worlds";
import { CATEGORY_LINE } from "@/features/places/discovery/CategoryCard";

const VALID_CATEGORIES: PlaceCategory[] = [
  "heritage",
  "food",
  "shopping",
  "parks",
  "riverfront_evening",
  "culture",
  "transport",
];

function isPlaceCategory(value: string): value is PlaceCategory {
  return (VALID_CATEGORIES as string[]).includes(value);
}

export function generateStaticParams() {
  return VALID_CATEGORIES.map((category) => ({ category }));
}

type CategoryPageProps = {
  params: Promise<{ category: string }>;
};

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { category } = await params;
  if (!isPlaceCategory(category)) return {};
  return { title: `${formatCategoryLabel(category)} — Yatranama` };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { category } = await params;
  if (!isPlaceCategory(category)) notFound();

  const provider = getPlaceProvider("lucknow");
  const loves = await readLoves();
  const places = lovedFirst(await provider.getPlacesByCategory("lucknow", category), loves);
  const allPlaces = await provider.getAllPlaces("lucknow");

  if (category === "food") {
    return (
      <div className="menu-page">
        <TableAtThisHour places={places} title={formatCategoryLabel(category)} hi={CATEGORY_HINDI[category]} />
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 md:py-20">
          <FoodMenu dishes={getDishes("lucknow")} places={places} loves={loves} />
          <section aria-labelledby="city-eats" className="mt-20 md:mt-28">
            <h2 id="city-eats" className="section-title">More kitchens across the city</h2>
            <p className="mx-auto mt-3 max-w-xl text-center text-lg text-ink-soft">Small shops, dhabas and tea stalls all over the city. Tap one for the way there.</p>
            <CityList city="lucknow" list="eat" />
          </section>
        </div>
        <PicksStrip kind="food" />
        <Echoes category={category} places={allPlaces} />
        <CultureNotes world="food" />
      </div>
    );
  }

  return (
    <>
      <WorldHead
        world={CATEGORY_WORLD[category]}
        title={formatCategoryLabel(category)}
        hi={CATEGORY_HINDI[category]}
        places={scenePhotos(places, category)}
      >
        {CATEGORY_LINE[category]}
      </WorldHead>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 md:py-12">
        {places.length === 0 ? (
          <div className="mt-10">
            <EmptyState
              title="Still curating this category"
              description="We're actively researching and verifying places here — check back soon."
            />
          </div>
        ) : (
          <CategoryPlaces category={category} places={places} loves={loves} />
        )}
        {category === "shopping" && (
          <section aria-labelledby="makers" className="mt-20 md:mt-28">
            <h2 id="makers" className="section-title">The shops behind the city</h2>
            <p className="mx-auto mt-3 max-w-xl text-center text-lg text-ink-soft">Chikan, attar, handloom and books from local shops, not malls. What you pay here stays in Lucknow.</p>
            <CityList city="lucknow" list="shops" />
          </section>
        )}
        {category === "shopping" && (
          <section className="mx-auto mt-20 max-w-2xl md:mt-28">
            <h2 className="section-title mb-6">What to buy, and fair prices</h2>
            <MarketGuide />
          </section>
        )}
      </div>
      {category !== "transport" && <PicksStrip kind={category === "shopping" ? "shop" : "place"} />}
      <Echoes category={category} places={allPlaces} />
      <CultureNotes world={CATEGORY_WORLD[category]} />
    </>
  );
}
