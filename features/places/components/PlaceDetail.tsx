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
import { OpeningTimes } from "./OpeningTimes";
import { Feedback } from "@/features/feedback/Feedback";
import { PlaceSource } from "./PlaceSource";
import { ElsewhereLinks } from "./ElsewhereLinks";
import { RideButtons } from "@/features/transport/components/RideButtons";
import PHOTO_RATIOS from "@/lib/data/photo-ratios.json";

export function PlaceDetail({ place, allPlaces, loves }: { place: Place; allPlaces: Place[]; loves?: number }) {
  const world = CATEGORY_WORLD[place.category];
  const { referencePoint } = useTrip();
  // Attribution only — independent of whether PlaceImage is currently able
  // to render this photo; the source credit stays valid either way.
  const image = place.images[0];
  const ratio = (image && (PHOTO_RATIOS as Record<string, number>)[image.url]) || 4 / 3;
  const directions = useDirectionsLink(place.coordinates, referencePoint?.coordinates, place.name);

  return (
    <article data-edge={world}>
      <span hidden data-world={world} />
      {/* The whole photo at its own shape: full width on phones, beside the name on wide screens. */}
      <div className="mx-auto max-w-7xl lg:grid lg:grid-cols-[1.2fr_1fr] lg:items-center lg:gap-10 lg:px-6 lg:pt-8">
        <div className="relative max-h-[75vh] w-full overflow-hidden lg:rounded-2xl" style={{ aspectRatio: ratio }}>
          <PlaceImage place={place} sizes="(min-width: 1024px) 40rem, 100vw" priority />
          <div className="place-edge lg:hidden" aria-hidden="true" />
        </div>
        <div className="px-4 sm:px-6 lg:px-0">
          <div className="mt-6 lg:mt-0">
            <Link href={`/explore/${place.category}`} className="inline-flex min-h-11 items-center gap-2 text-lg font-semibold text-saffron-600 underline-offset-4 hover:underline">
              <span lang="hi">{CATEGORY_HINDI[place.category]}</span> {formatCategoryLabel(place.category)}
            </Link>
            <h1 className="text-[clamp(2.3rem,8vw,4.2rem)] leading-[1] text-navy-900 lg:text-[clamp(2.6rem,4.4vw,4rem)]">{place.name}</h1>
          </div>
          <p className="mt-5 max-w-2xl text-xl leading-snug text-ink">{place.description}</p>
          <div className="mt-3">
            <DistanceBadge coordinates={place.coordinates} />
          </div>
          <OpeningTimes place={place} />
          {place.category !== "transport" && (
            <Feedback
              about={place.id}
              {...(place.openingHours
                ? { question: "Been here? Were these timings right?", yes: "Yes, right", no: "No, different", ask: "What were the timings when you went?" }
                : { question: "Been here? Do you know the timings?", no: "Tell us the timings", ask: "When was it open, and which day did you go?" })}
            />
          )}
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <ReferencePointPicker places={allPlaces} />
          <span className="flex items-center gap-1 text-ink-soft">
            <SavedToggle placeId={place.id} placeName={place.name} />
            {loves && <span>Loved by {loves} travellers</span>}
          </span>
        </div>
        <p className="mt-3 text-sm text-ink-soft">
          {image ? `${image.dishOnly ? "Photo of the dish, not taken here" : "Photo"}: ${image.source}` : "We have no free photo of this place yet, so this is the street map around it."}
        </p>
      </div>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 pb-16 sm:px-6 sm:grid-cols-3">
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

          <section>
            <h2 className="font-display text-xl text-navy-900">Book a ride here</h2>
            <div className="mt-3">
              <RideButtons to={place} from={referencePoint ? { name: referencePoint.label, coordinates: referencePoint.coordinates } : undefined} />
            </div>
          </section>

          <ElsewhereLinks place={place} />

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
