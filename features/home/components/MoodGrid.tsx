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
  { category: "heritage", title: "History & monuments", hint: "Imambaras, gateways, 1857 ruins" },
  { category: "food", title: "Food trail", hint: "Kebabs, biryani, chaat, kulfi" },
  { category: "shopping", title: "Markets & malls", hint: "Chikankari lanes to Lulu Mall" },
  { category: "parks", title: "Parks & green", hint: "Lakes, lawns, morning walks" },
  { category: "riverfront_evening", title: "Riverfront evenings", hint: "Gomti, Marine Drive, sunsets" },
  { category: "culture", title: "Culture & leisure", hint: "Museum, zoo, Ekana Stadium" },
];

/** Home "what are you in the mood for" grid: each mood opens its places,
 * or starts a short plan built around it. */
export function MoodGrid({ places }: { places: Place[] }) {
  return (
    <section className="mx-auto max-w-6xl px-6 py-16">
      <h2 className="font-display text-[clamp(1.9rem,6vw,2.75rem)] leading-[1.08] text-navy-900">
        Six ways to spend a day
      </h2>
      <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">
        {MOODS.map((mood) => {
          const inMood = places.filter((p) => p.category === mood.category);
          const cover = selectRepresentativePlace(places, mood.category);
          return (
            <div key={mood.category} className="group relative h-56 overflow-hidden rounded-card shadow-soft md:h-64">
              <div className="absolute inset-0">
                {cover ? (
                  <PlaceImage place={cover} sizes="(min-width: 768px) 33vw, 50vw" tone="dark" />
                ) : (
                  <div className="h-full w-full bg-navy-900" />
                )}
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-navy-950/95 via-navy-950/40 to-transparent" />
              <div className="relative flex h-full flex-col justify-end p-4 md:p-6">
                <p className="text-xs font-semibold text-gold-400">{inMood.length} places</p>
                <h3 className="font-display text-lg leading-tight text-ivory md:text-2xl">
                  <Link href={`/explore/${mood.category}`} className="after:absolute after:inset-0">{mood.title}</Link>
                </h3>
                <p className="mt-1 hidden text-sm text-ivory/80 sm:block">{mood.hint}</p>
                <Link
                  href={`/plan?mood=${mood.category}`}
                  aria-label={`Plan a day of ${mood.title}`}
                  className="relative mt-3 flex min-h-11 items-center self-start rounded-xl bg-[#b0431a] px-4 text-sm font-semibold text-[#fffaf0] hover:bg-[#8c2f1c]"
                >
                  Plan this
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
