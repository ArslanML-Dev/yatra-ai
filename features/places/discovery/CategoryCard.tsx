import Link from "next/link";
import type { Place, PlaceCategory } from "@/types/place";
import { formatCategoryLabel } from "@/lib/utils/format";
import { CATEGORY_HINDI } from "@/lib/data/category-hindi";
import { PlaceImage } from "@/features/places/components/PlaceImage";

const descriptions: Record<PlaceCategory, string> = {
  heritage: "Imambaras, gateways and the stories carved into old Lucknow.",
  food: "Galouti kebabs, nihari, chaat and the tea stalls locals swear by.",
  shopping: "Chikankari markets and the bazaars of Chowk and Aminabad.",
  parks: "Green, walkable spaces for a slower afternoon or evening.",
  riverfront_evening: "Gomti riverfront and the city as the light changes.",
  culture: "Museums, the zoo and Ekana Stadium: Lucknow's culture and leisure stops.",
  transport: "Getting in, out, and around the city without the guesswork.",
};

export function CategoryCard({ category, place }: { category: PlaceCategory; place?: Place }) {
  return (
    <Link href={`/explore/${category}`} className="group block">
      <div className="relative aspect-[3/2] overflow-hidden rounded-xl bg-navy-950">
        {place && <PlaceImage place={place} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" tone="dark" iconSize="lg" />}
      </div>
      <div className="name-board -mt-12 ml-4 px-5 py-3">
        <p lang="hi" className="text-lg leading-tight">{CATEGORY_HINDI[category]}</p>
        <h3 className="text-2xl leading-none">{formatCategoryLabel(category)}</h3>
      </div>
      <p className="mt-3 pl-4 text-base leading-snug text-ink-soft underline-offset-4 group-hover:underline">{descriptions[category]}</p>
    </Link>
  );
}
