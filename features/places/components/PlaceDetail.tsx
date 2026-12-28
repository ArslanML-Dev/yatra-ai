"use client";

import Link from "next/link";
import type { Place } from "@/types/place";
import { CATEGORY_WORLD } from "@/lib/theme/worlds";
import { CATEGORY_HINDI } from "@/lib/data/category-hindi";
import { formatCategoryLabel, formatMinutes } from "@/lib/utils/format";
import { useDirectionsLink } from "@/lib/geo/use-directions-link";
import { useTrip } from "@/features/itinerary/trip/use-trip";
import { DistanceBadge } from "./DistanceBadge";
import { ReferencePointPicker } from "./ReferencePointPicker";
import { SavedToggle } from "./SavedToggle";
import { PlaceImage } from "./PlaceImage";
import { findsAt } from "@/lib/data/lucknow-finds";
import { MarketGuide } from "./MarketGuide";
import { QuieterChoice } from "./QuieterChoice";
import { AskAboutPlace } from "./AskAboutPlace";
import { PlaceSource } from "./PlaceSource";

export function PlaceDetail({ place, allPlaces, loves }: { place: Place; allPlaces: Place[]; loves?: number }) {
  const world = CATEGORY_WORLD[place.category];
  const { referencePoint } = useTrip();
  // Attribution only — independent of whether PlaceImage is currently able
  // to render this photo; the source credit stays valid either way.
  const image = place.images[0];
  const directions = useDirectionsLink(place.coordinates, referencePoint?.coordinates, place.name);

  return (
    <article data-edge={world}>
      <span hidden data-world={world} />
      <div className="relative h-[52vh] min-h-72 w-full overflow-hidden bg-navy-950">
        <PlaceImage place={place} sizes="100vw" priority tone="dark" className="object-cover" />
        <div className="place-edge" aria-hidden="true" />
      </div>
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <div className="mt-6">
          <Link href={`/explore/${place.category}`} className="inline-flex min-h-11 items-center gap-2 text-lg font-semibold text-saffron-600 underline-offset-4 hover:underline">
            <span lang="hi">{CATEGORY_HINDI[place.category]}</span> {formatCategoryLabel(place.category)}
          </Link>
          <h1 className="text-[clamp(2.3rem,8vw,4.2rem)] leading-[1] text-navy-900">{place.name}</h1>
        </div>
        <p className="mt-5 max-w-2xl text-xl leading-snug text-ink">{place.description}</p>
        <div className="mt-3">
          <DistanceBadge coordinates={place.coordinates} />
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <ReferencePointPicker places={allPlaces} />
          <span className="flex items-center gap-1 text-ink-soft">
            <SavedToggle placeId={place.id} placeName={place.name} />
            {loves && <span>Loved by {loves} travellers</span>}
          </span>
        </div>
        {image && (
          <p className="mt-3 text-xs text-ink-soft">
            {image.dishOnly ? "Photo of the dish, not taken here" : "Photo"}: {image.source}
          </p>
        )}
      </div>

      <div className="mx-auto grid max-w-4xl grid-cols-1 gap-10 px-6 pb-16 sm:grid-cols-3">
        <div className="sm:col-span-2 flex flex-col gap-8">
          <section>
            <h2 className="font-display text-xl text-navy-900">Why visit</h2>
            <p className="mt-2 text-ink-soft">{place.whyVisit}</p>
          </section>

          {place.historicalContext && (
            <section>
              <h2 className="font-display text-xl text-navy-900">History</h2>
              <p className="mt-2 text-ink-soft">{place.historicalContext}</p>
            </section>
          )}

          {place.knownFor && place.knownFor.length > 0 && (
            <section>
              <h2 className="font-display text-xl text-navy-900">Known for</h2>
              <ul className="mt-2 flex flex-col gap-1.5 text-ink-soft">
                {place.knownFor.map((item) => (
                  <li key={item} className="flex gap-2">
                    <span aria-hidden="true" className="text-saffron-600">
                      •
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <QuieterChoice place={place} allPlaces={allPlaces} />

          {findsAt(place.id).length > 0 && (
            <section>
              <h2 className="mb-4 font-display text-xl text-navy-900">What to buy, and fair prices</h2>
              <MarketGuide marketId={place.id} />
            </section>
          )}

          {place.transportNote && (
            <section>
              <h2 className="font-display text-xl text-navy-900">Getting there</h2>
              <p className="mt-2 text-ink-soft">{place.transportNote}</p>
            </section>
          )}

          {place.visitingNorms && (
            <section>
              <h2 className="font-display text-xl text-navy-900">Before you go in</h2>
              <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-5 text-ink-soft">
                {place.visitingNorms.map((n) => <li key={n}>{n}</li>)}
              </ul>
            </section>
          )}

          <AskAboutPlace placeId={place.id} placeName={place.name} />

          <PlaceSource place={place} />
        </div>

        <aside className="flex flex-col gap-6 rounded-2xl border border-sandstone-200/70 bg-white p-6 h-fit">
          {place.estimatedVisitMinutes > 0 && (
            <div>
              <p className="text-xs font-medium text-ink-soft">
                Time required
              </p>
              <p className="mt-1 font-display text-lg text-navy-900">
                {formatMinutes(place.estimatedVisitMinutes)}
              </p>
            </div>
          )}
          {place.bestTime && (
            <div>
              <p className="text-xs font-medium text-ink-soft">
                Best time
              </p>
              <p className="mt-1 text-sm text-ink-soft">{place.bestTime}</p>
            </div>
          )}
          {place.address && (
            <div>
              <p className="text-xs font-medium text-ink-soft">
                Address
              </p>
              <p className="mt-1 text-sm text-ink-soft">{place.address}</p>
            </div>
          )}
          <a
            href={directions?.url}
            className="inline-flex items-center justify-center rounded-lg bg-navy-900 px-5 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-navy-800"
          >
            Get directions
          </a>
        </aside>
      </div>
    </article>
  );
}
