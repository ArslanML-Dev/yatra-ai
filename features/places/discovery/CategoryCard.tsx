import { ViewTransition } from "react";
import Link from "next/link";
import type { Place, PlaceCategory } from "@/types/place";
import { formatCategoryLabel } from "@/lib/utils/format";
import { CATEGORY_WORLD } from "@/lib/theme/worlds";
import { CATEGORY_HINDI } from "@/lib/data/category-hindi";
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

/** A category's tile on Explore: its own colour, its photo in its own shape. */
export function CategoryCard({ category, place }: { category: PlaceCategory; place?: Place }) {
  const world = CATEGORY_WORLD[category];
  return (
    <Link href={`/explore/${category}`} data-tint={world} className="tile group flex items-center gap-5 p-5">
      <ViewTransition name={`world-${world}`} share="world-morph" default="none">
        <div className="cut w-[42%] shrink-0">
          <div className="cut-photo">
            {place && <PlaceImage place={place} sizes="(min-width: 1024px) 200px, 40vw" tone="dark" iconSize="sm" />}
          </div>
        </div>
      </ViewTransition>
      <div className="min-w-0">
        <p lang="hi" className="text-lg leading-tight">{CATEGORY_HINDI[category]}</p>
        <h3 className="mt-1 text-[1.65rem] leading-[1.08] underline-offset-4 group-hover:underline">{formatCategoryLabel(category)}</h3>
        <p className="mt-2 text-base leading-snug">{CATEGORY_LINE[category]}</p>
      </div>
    </Link>
  );
}
