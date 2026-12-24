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

/** A category's tile on Explore: one photo, with its name on it. */
export function CategoryCard({ category, place }: { category: PlaceCategory; place?: Place }) {
  const world = CATEGORY_WORLD[category];
  return (
    <Link href={`/explore/${category}`} data-tint={world} className="tile group">
      <ViewTransition name={`world-${world}`} share="world-morph" default="none">
        <div className="absolute inset-0 overflow-hidden">
          {place && <PlaceImage place={place} sizes="(min-width: 768px) 50vw, 100vw" tone="dark" iconSize="sm" className="slow-zoom" />}
        </div>
      </ViewTransition>
      <div className="tile-words">
        <p lang="hi" className="text-lg leading-tight">{CATEGORY_HINDI[category]}</p>
        <h3 className="mt-1 text-[1.9rem] leading-[1.08]">{formatCategoryLabel(category)}</h3>
        <p className="mt-2 text-base leading-snug">{CATEGORY_LINE[category]}</p>
      </div>
    </Link>
  );
}
