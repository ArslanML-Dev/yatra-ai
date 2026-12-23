// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import type { PlaceCategory } from "@/types/place";
import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { formatCategoryLabel } from "@/lib/utils/format";
import { CategoryPlaces } from "@/features/places/components/CategoryPlaces";
import { EmptyState } from "@/components/ui/EmptyState";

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
  const places = await provider.getPlacesByCategory("lucknow", category);

  return (
    <div className="mx-auto max-w-6xl px-6 py-8 md:py-14">
      <Link href="/explore" className="text-sm font-medium text-saffron-600 hover:underline">
        All categories
      </Link>
      <h1 className="font-display text-[clamp(2.25rem,7vw,3rem)] leading-[1.05] text-navy-900">
        {formatCategoryLabel(category)}
      </h1>

      {places.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            title="Still curating this category"
            description="We're actively researching and verifying places here — check back soon."
          />
        </div>
      ) : (
        <CategoryPlaces category={category} places={places} />
      )}
    </div>
  );
}
