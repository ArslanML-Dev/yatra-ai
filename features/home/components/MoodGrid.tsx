import Link from "next/link";
import type { Place, PlaceCategory } from "@/types/place";
import { PlaceImage } from "@/features/places/components/PlaceImage";
import { selectRepresentativePlace } from "@/lib/data/select-representative-place";

interface Mood {
  category: PlaceCategory;
  title: string;
  hint: string;
}

const MOODS: Mood[] = [
  { category: "heritage", title: "Monuments and history", hint: "Prayer halls, gateways and the ruins of 1857" },
  { category: "food", title: "Food", hint: "Kebabs, biryani, street snacks and sweets" },
  { category: "shopping", title: "Markets", hint: "Hand embroidery, old bazaars and malls" },
  { category: "parks", title: "Parks", hint: "Lakes, lawns and morning walks" },
  { category: "riverfront_evening", title: "By the river", hint: "The Gomti after dark" },
  { category: "culture", title: "Culture", hint: "Museum, zoo and cricket" },
];

/** Six kinds of day, two large and four small. Open the places, or plan a day around one. */
export function MoodGrid({ places }: { places: Place[] }) {
  return (
    <section aria-labelledby="days-title" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 md:py-32">
      <h2 id="days-title" className="home-title">Choose your kind of day</h2>
      <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:mt-14 lg:grid-cols-4 lg:gap-y-14">
        {MOODS.map((mood, i) => {
          const cover = selectRepresentativePlace(places, mood.category);
          const large = i < 2;
          return (
            <li key={mood.category} data-reveal className={`group relative ${large ? "col-span-2" : ""}`}>
              <div className={`relative overflow-hidden bg-dusk ${large ? "aspect-[3/2]" : "aspect-[4/5]"}`}>
                {cover && <PlaceImage place={cover} sizes={large ? "(min-width: 1024px) 620px, 100vw" : "(min-width: 1024px) 300px, 50vw"} iconSize="sm" className="slow-zoom" />}
              </div>
              <h3 className="mt-4 text-[1.4rem] leading-tight text-navy-900 sm:text-[1.65rem]">
                <Link href={`/explore/${mood.category}`} className="after:absolute after:inset-0">{mood.title}</Link>
              </h3>
              <p className="mt-1 text-base leading-snug text-ink-soft">{mood.hint}</p>
              <Link href={`/plan?mood=${mood.category}`} aria-label={`Plan a day: ${mood.title}`} className="relative inline-flex min-h-11 items-center font-semibold text-saffron-600 underline-offset-4 hover:underline">
                Plan this day
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
