// Author: ArslanML-Dev
// Project: Yatra AI
// Created by Arslan Khan.

import { notFound } from "next/navigation";
import type { Metadata } from "next";
import type { PlaceCategory } from "@/types/place";
import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { scenePhotos } from "@/lib/data/select-representative-place";
import { formatCategoryLabel } from "@/lib/utils/format";
import { MarketGuide } from "@/features/places/components/MarketGuide";
import { CategoryPlaces } from "@/features/places/components/CategoryPlaces";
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
  return { title: `${formatCategoryLabel(category)} — Yatra AI` };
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
        <div className="mx-auto max-w-[90rem] px-4 py-10 sm:px-6 md:py-14">
          <CategoryPlaces category={category} places={places} loves={loves} />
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
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 md:py-12">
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
          <section className="mt-14 max-w-2xl">
            <h2 className="mb-6 text-[clamp(1.9rem,5vw,2.8rem)] leading-[1.05] text-navy-900">What to buy, and fair prices</h2>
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
