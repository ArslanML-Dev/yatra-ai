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
 * jaali band.
 */
export function HighlightsGrid({ places }: { places: Place[] }) {
  if (places.length === 0) return null;

  return (
    <section className="bg-jaali relative overflow-hidden bg-ivory-dim/60 py-16 md:py-24">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="text-h2 font-display text-navy-900">Start with these {places.length}</h2>
            <p className="mt-3 text-ink/80">The places a first visit should include, from Nawabi halls to the Gomti at dusk.</p>
          </div>
          <Link href="/explore" className="group inline-flex items-center gap-2 min-h-11 rounded-xl border-2 border-navy-900 px-5 text-sm font-semibold text-navy-900 hover:bg-sandstone-100">
            See all of Lucknow
          </Link>
        </div>

        <ol className="grid auto-rows-[11rem] grid-cols-2 gap-3 sm:auto-rows-[13rem] md:gap-4 lg:grid-cols-4">
          {places.map((place, i) => (
            <li key={place.id} className={`group relative overflow-hidden rounded-2xl bg-navy-950 shadow-soft ${spanFor(i)}`}>
              <Link href={`/place/${place.id}`} className="absolute inset-0 block focus-visible:outline-offset-[-4px]">
                <div className="absolute inset-0">
                  <PlaceImage place={place} sizes={i === 0 ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 25vw, 50vw"} priority={i === 0} tone="dark" />
                </div>
                <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(5,12,24,0)_35%,rgba(5,12,24,0.55)_65%,rgba(5,12,24,0.92)_100%)]" />
                <div className="absolute inset-x-0 bottom-0 p-4 md:p-5">
                  <h3 className={`font-display leading-tight text-white ${i === 0 ? "text-2xl md:text-4xl" : "text-lg md:text-xl"}`}>{place.name}</h3>
                  {i === 0 && <p className="mt-2 hidden max-w-md text-sm text-white/85 sm:line-clamp-2">{place.description}</p>}
                  <div className="mt-2 flex flex-wrap gap-1.5 text-[12px] font-semibold text-white/90">
                    {place.estimatedVisitMinutes > 0 && <span className="rounded-full bg-navy-950/60 px-2.5 py-0.5">{formatMinutes(place.estimatedVisitMinutes)}</span>}
                    {place.bestTime && (i === 0 || i === 5) && <span className="hidden rounded-full bg-navy-950/60 px-2.5 py-0.5 sm:inline">{shortBestTime(place.bestTime)}</span>}
                  </div>
                </div>
              </Link>
              <div className="absolute right-3 top-3 z-10 rounded-full bg-white/90">
                <SavedToggle placeId={place.id} placeName={place.name} />
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
