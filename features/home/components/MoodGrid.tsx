import Link from "next/link";
import type { Place, PlaceCategory } from "@/types/place";
import { CATEGORY_WORLD } from "@/lib/theme/worlds";
import { PlaceImage } from "@/features/places/components/PlaceImage";
import { selectRepresentativePlace } from "@/lib/data/select-representative-place";

interface Mood {
  category: PlaceCategory;
  title: string;
  hint: string;
}

const MOODS: Mood[] = [
  { category: "heritage", title: "History & monuments", hint: "Imambaras, gateways, 1857 ruins" },
  { category: "food", title: "Food trail", hint: "Kebabs, biryani, chaat, kulfi" },
  { category: "shopping", title: "Markets & malls", hint: "Chikankari lanes to Lulu Mall" },
  { category: "parks", title: "Parks & green", hint: "Lakes, lawns, morning walks" },
  { category: "riverfront_evening", title: "Riverfront evenings", hint: "Gomti, Marine Drive, sunsets" },
  { category: "culture", title: "Culture & leisure", hint: "Museum, zoo, Ekana Stadium" },
];

/** Six kinds of day: open the places, or start a plan around one. */
export function MoodGrid({ places }: { places: Place[] }) {
  return (
    <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6 md:pt-28">
      <h2 className="home-title">What kind of day?</h2>
      <p className="mt-3 text-lg text-ink-soft">One city, six tempers. Pick the one that suits yours.</p>
      <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:mt-12 md:gap-x-10 md:gap-y-14 lg:grid-cols-3">
        {MOODS.map((mood) => {
          const count = places.filter((p) => p.category === mood.category).length;
          const cover = selectRepresentativePlace(places, mood.category);
          return (
            <li key={mood.category} data-reveal data-tint={CATEGORY_WORLD[mood.category]} className="day-kind group relative">
              <div className="cut">
                <div className="cut-photo">{cover && <PlaceImage place={cover} sizes="(min-width: 1280px) 390px, (min-width: 1024px) 30vw, 46vw" />}</div>
              </div>
              <div className="mt-4 min-w-0 md:mt-5">
                <h3 className="text-xl leading-tight text-navy-900 underline-offset-4 group-hover:underline md:text-3xl">
                  <Link href={`/explore/${mood.category}`} className="after:absolute after:inset-0">{mood.title}</Link>
                </h3>
                <p className="mt-1.5 text-base leading-snug md:text-lg text-ink-soft">{mood.hint}. {count} places.</p>
                <Link href={`/plan?mood=${mood.category}`} aria-label={`Plan a day of ${mood.title}`} className="relative -mb-2 inline-flex min-h-11 items-center font-semibold text-saffron-600 underline underline-offset-4">
                  Plan this day
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
