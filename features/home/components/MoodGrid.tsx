import Link from "next/link";
import type { Place, PlaceCategory } from "@/types/place";
import { PlaceImage } from "@/features/places/components/PlaceImage";
import { CATEGORY_HINDI } from "@/lib/data/category-hindi";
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

/** Six moods, each a photo with its name board: open its places, or start a plan around it. */
export function MoodGrid({ places }: { places: Place[] }) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 md:py-20">
      <h2 className="text-[clamp(1.9rem,5vw,2.9rem)] leading-none text-navy-900">Six ways to spend a day</h2>
      <ul className="mt-8 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {MOODS.map((mood) => {
          const count = places.filter((p) => p.category === mood.category).length;
          const cover = selectRepresentativePlace(places, mood.category);
          return (
            <li key={mood.category} data-reveal className="group relative">
              <div className="relative aspect-[3/2] overflow-hidden rounded-xl bg-navy-950">
                {cover && (
                  <div data-parallax className="absolute inset-0">
                    <PlaceImage place={cover} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" tone="dark" />
                  </div>
                )}
              </div>
              <div className="name-board -mt-12 ml-4 px-5 py-3">
                <p lang="hi" className="text-lg leading-tight">{CATEGORY_HINDI[mood.category]}</p>
                <h3 className="text-2xl leading-none">
                  <Link href={`/explore/${mood.category}`} className="after:absolute after:inset-0">{mood.title}</Link>
                </h3>
              </div>
              <div className="mt-3 flex items-center justify-between gap-3 pl-4">
                <p className="text-base leading-snug text-ink-soft">{mood.hint}. {count} places.</p>
                <Link
                  href={`/plan?mood=${mood.category}`}
                  aria-label={`Plan a day of ${mood.title}`}
                  className="relative flex min-h-11 shrink-0 items-center rounded-lg bg-navy-900 px-4 font-semibold text-ivory hover:bg-navy-800"
                >
                  Plan this
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
