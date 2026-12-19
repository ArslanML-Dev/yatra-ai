import Link from "next/link";
import type { Place } from "@/types/place";
import { formatMinutes } from "@/lib/utils/format";
import { PlaceImage } from "@/features/places/components/PlaceImage";
import { SavedToggle } from "@/features/places/components/SavedToggle";

/** "Evening; a musical fountain show..." -> "Evening". */
function shortBestTime(text: string): string {
  const first = text.split(/[;,(]/)[0].trim();
  return first.length > 30 ? `${first.slice(0, 28).trimEnd()}…` : first;
}

/** Mosaic spans: one big lead photo, one wide tile, the rest square. */
function spanFor(i: number): string {
  if (i === 0) return "col-span-2 row-span-2";
  if (i === 5) return "col-span-2";
  return "";
}

/**
 * Home "Lucknow, at a glance": the must-sees as a photo mosaic on a warm
 * jaali band, numbered like stops on a walk, each tile rising gently into
 * view as you scroll.
 */
export function HighlightsGrid({ places }: { places: Place[] }) {
  if (places.length === 0) return null;

  return (
    <section className="bg-jaali relative overflow-hidden bg-ivory-dim/60 py-16 md:py-24">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-caption font-medium uppercase text-saffron-600">Start here</p>
            <h2 className="mt-3 text-h2 font-display text-navy-900">Lucknow, at a glance</h2>
            <p className="mt-3 text-ink/80">The {places.length} places every first visit should include, from Nawabi halls to the Gomti at dusk.</p>
          </div>
          <Link href="/explore" className="group inline-flex items-center gap-2 rounded-full border-2 border-saffron-500 px-5 py-2.5 text-sm font-bold text-saffron-600 transition hover:bg-saffron-500 hover:text-white">
            See all of Lucknow <span className="transition-transform group-hover:translate-x-1" aria-hidden="true">→</span>
          </Link>
        </div>

        <ol className="grid auto-rows-[11rem] grid-cols-2 gap-3 sm:auto-rows-[13rem] md:gap-4 lg:grid-cols-4">
          {places.map((place, i) => (
            <li key={place.id} className={`glance-tile group relative overflow-hidden rounded-2xl bg-navy-950 shadow-soft ${spanFor(i)}`}>
              <Link href={`/place/${place.id}`} className="absolute inset-0 block focus-visible:outline-offset-[-4px]">
                <div className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-[1.06] group-focus-within:scale-[1.06]">
                  <PlaceImage place={place} sizes={i === 0 ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 25vw, 50vw"} priority={i === 0} tone="dark" />
                </div>
                <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(5,12,24,0)_35%,rgba(5,12,24,0.55)_65%,rgba(5,12,24,0.92)_100%)]" />
                <div className="absolute inset-x-0 bottom-0 p-4 md:p-5">
                  <p className="font-display text-sm text-[#e7b54a]">{String(i + 1).padStart(2, "0")}</p>
                  <h3 className={`font-display leading-tight text-white ${i === 0 ? "text-2xl md:text-4xl" : "text-lg md:text-xl"}`}>{place.name}</h3>
                  {i === 0 && <p className="mt-2 hidden max-w-md text-sm text-white/85 sm:line-clamp-2">{place.description}</p>}
                  <div className="mt-2 flex flex-wrap gap-1.5 text-[12px] font-semibold text-white/90">
                    {place.estimatedVisitMinutes > 0 && <span className="rounded-full bg-white/15 px-2.5 py-0.5 backdrop-blur">⏱ {formatMinutes(place.estimatedVisitMinutes)}</span>}
                    {place.bestTime && (i === 0 || i === 5) && <span className="hidden rounded-full bg-white/15 px-2.5 py-0.5 backdrop-blur sm:inline">🕒 {shortBestTime(place.bestTime)}</span>}
                  </div>
                  <span className="mt-3 block h-0.5 w-8 bg-[#e0702a] transition-[width] duration-500 group-hover:w-20" aria-hidden="true" />
                </div>
              </Link>
              <div className="absolute right-3 top-3 z-10 rounded-full bg-white/90 backdrop-blur">
                <SavedToggle placeId={place.id} placeName={place.name} />
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
