import { ViewTransition } from "react";
import Link from "next/link";
import type { Place, PlaceCategory } from "@/types/place";
import { formatCategoryLabel } from "@/lib/utils/format";
import { CATEGORY_WORLD } from "@/lib/theme/worlds";
import { CATEGORY_HINDI } from "@/lib/data/category-hindi";
import { Niche } from "@/components/world/Niche";
import { PlaceImage } from "@/features/places/components/PlaceImage";

export const CATEGORY_LINE: Record<PlaceCategory, string> = {
  heritage: "Imambaras, gateways and the stories carved into old Lucknow.",
  food: "Galouti kebabs, nihari, chaat and the tea stalls locals swear by.",
  shopping: "Chikankari markets and the bazaars of Chowk and Aminabad.",
  parks: "Green, walkable spaces for a slower afternoon or evening.",
  riverfront_evening: "Gomti riverfront and the city as the light changes.",
  culture: "Museums, the zoo and Ekana Stadium: Lucknow's culture and leisure stops.",
  transport: "Getting in, out, and around the city without the guesswork.",
};

/** A category on Explore: its photo in an arch, its name under it. */
export function CategoryCard({ category, place }: { category: PlaceCategory; place?: Place }) {
  return (
    <Link href={`/explore/${category}`} className="group block">
      <ViewTransition name={`world-${CATEGORY_WORLD[category]}`} share="world-morph" default="none">
        <Niche>{place && <PlaceImage place={place} sizes="(min-width: 768px) 300px, 45vw" tone="dark" iconSize="sm" />}</Niche>
      </ViewTransition>
      <span lang="hi" className="mt-4 block text-lg leading-tight text-saffron-600">{CATEGORY_HINDI[category]}</span>
      <h3 className="mt-1 text-[1.45rem] leading-tight text-navy-900 underline-offset-4 group-hover:underline sm:text-[1.65rem]">{formatCategoryLabel(category)}</h3>
      <p className="mt-1.5 hidden text-base leading-snug text-ink-soft sm:block">{CATEGORY_LINE[category]}</p>
    </Link>
  );
}
