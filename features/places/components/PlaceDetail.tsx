"use client";

import type { Place } from "@/types/place";
import { formatCategoryLabel, formatMinutes } from "@/lib/utils/format";
import { useDirectionsLink } from "@/lib/geo/use-directions-link";
import { useTrip } from "@/features/itinerary/trip/use-trip";
import { DistanceBadge } from "./DistanceBadge";
import { ReferencePointPicker } from "./ReferencePointPicker";
import { SavedToggle } from "./SavedToggle";
import { PlaceImage } from "./PlaceImage";
import { AskAboutPlace } from "./AskAboutPlace";

export function PlaceDetail({ place, allPlaces }: { place: Place; allPlaces: Place[] }) {
  const { referencePoint } = useTrip();
  // Attribution only — independent of whether PlaceImage is currently able
  // to render this photo; the source credit stays valid either way.
  const image = place.images[0];
  const directions = useDirectionsLink(place.coordinates, referencePoint?.coordinates, place.name);

  return (
    <article>
      <div className="relative h-[48vh] min-h-72 w-full overflow-hidden bg-navy-950">
        <PlaceImage place={place} sizes="100vw" priority tone="dark" className="object-cover" />
      </div>
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <div className="board-stand relative z-10 -mt-16">
          <div className="name-board">
            <p className="text-lg font-semibold leading-tight">{formatCategoryLabel(place.category)}</p>
            <h1 className="text-[clamp(2.1rem,8vw,3.6rem)] leading-[0.98]">{place.name}</h1>
          </div>
        </div>
        <p className="mt-5 max-w-2xl text-xl leading-snug text-ink">{place.description}</p>
        <div className="mt-3">
          <DistanceBadge coordinates={place.coordinates} />
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <ReferencePointPicker places={allPlaces} />
          <SavedToggle placeId={place.id} placeName={place.name} />
        </div>
        {image && (
          <p className="mt-3 text-xs text-ink-soft/60">
            Photo: {image.source}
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

          {place.transportNote && (
            <section>
              <h2 className="font-display text-xl text-navy-900">Getting there</h2>
              <p className="mt-2 text-ink-soft">{place.transportNote}</p>
            </section>
          )}

          <AskAboutPlace placeId={place.id} placeName={place.name} />
        </div>

        <aside className="flex flex-col gap-6 rounded-2xl border border-sandstone-200/70 bg-white p-6 h-fit">
          {place.estimatedVisitMinutes > 0 && (
            <div>
              <p className="text-xs font-medium text-ink-soft/70">
                Time required
              </p>
              <p className="mt-1 font-display text-lg text-navy-900">
                {formatMinutes(place.estimatedVisitMinutes)}
              </p>
            </div>
          )}
          {place.bestTime && (
            <div>
              <p className="text-xs font-medium text-ink-soft/70">
                Best time
              </p>
              <p className="mt-1 text-sm text-ink-soft">{place.bestTime}</p>
            </div>
          )}
          {place.address && (
            <div>
              <p className="text-xs font-medium text-ink-soft/70">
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
