"use client";

import type { Place } from "@/types/place";
import { formatCategoryLabel, formatMinutes } from "@/lib/utils/format";
import { getSource } from "@/lib/data/sources";
import { useDirectionsLink } from "@/lib/geo/use-directions-link";
import { buildEarthUrl } from "@/lib/geo/earth-url";
import { useTrip } from "@/features/itinerary/trip/use-trip";
import { SourceBadge } from "./SourceBadge";
import { DistanceBadge } from "./DistanceBadge";
import { ReferencePointPicker } from "./ReferencePointPicker";
import { SavedToggle } from "./SavedToggle";
import { PlaceImage } from "./PlaceImage";
import { AskAboutPlace } from "./AskAboutPlace";
import { LiveNavigationPanel } from "@/features/transport/navigation/LiveNavigationPanel";
import { Badge } from "@/components/ui/Badge";

export function PlaceDetail({ place, allPlaces }: { place: Place; allPlaces: Place[] }) {
  const { referencePoint } = useTrip();
  // Attribution only — independent of whether PlaceImage is currently able
  // to render this photo; the source credit stays valid either way.
  const image = place.images[0];
  const directions = useDirectionsLink(place.coordinates, referencePoint?.coordinates);
  const sourceLabel = getSource(place.source)?.label;

  return (
    <article>
      <div className="relative flex h-[52vh] min-h-80 w-full items-end overflow-hidden bg-navy-950">
        <PlaceImage place={place} sizes="100vw" priority tone="dark" className="object-cover" />
        <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-navy-950 via-navy-950/50 to-navy-950/10" />
        <div className="relative z-10 mx-auto w-full max-w-4xl px-6 pb-10">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="translucent">{formatCategoryLabel(place.category)}</Badge>
            <SourceBadge status={place.verificationStatus} />
            <DistanceBadge coordinates={place.coordinates} tone="light" />
          </div>
          <h1 className="mt-4 text-h1 font-display text-ivory">{place.name}</h1>
          <p className="mt-3 max-w-2xl text-body-lg text-ivory/80">{place.description}</p>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <ReferencePointPicker places={allPlaces} />
          <SavedToggle placeId={place.id} placeName={place.name} />
        </div>
        {image && (
          <p className="mt-3 text-xs text-ink-soft/60">
            Image: {image.source}
            {image.sourceUrl && (
              <>
                {" "}
                &middot;{" "}
                <a href={image.sourceUrl} className="underline" target="_blank" rel="noopener noreferrer">
                  source
                </a>
              </>
            )}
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
              <p className="text-xs font-medium uppercase tracking-wide text-ink-soft/70">
                Time required
              </p>
              <p className="mt-1 font-display text-lg text-navy-900">
                {formatMinutes(place.estimatedVisitMinutes)}
              </p>
            </div>
          )}
          {place.bestTime && (
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-ink-soft/70">
                Best time
              </p>
              <p className="mt-1 text-sm text-ink-soft">{place.bestTime}</p>
            </div>
          )}
          {place.address && (
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-ink-soft/70">
                Address
              </p>
              <p className="mt-1 text-sm text-ink-soft">{place.address}</p>
            </div>
          )}
          <a
            href={directions?.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center rounded-full bg-navy-900 px-5 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-navy-800"
          >
            Open in {directions?.label ?? "Google Maps"}
          </a>
          <a
            href={buildEarthUrl(place.coordinates)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center rounded-full border border-navy-900/20 px-5 py-2.5 text-sm font-medium text-navy-900 transition-colors hover:bg-sandstone-100"
          >
            🌐 View in 3D (Google Earth)
          </a>
          <LiveNavigationPanel destinationName={place.name} destination={place.coordinates} />
          {place.sourceUrl && (
            <a
              href={place.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-ink-soft/70 underline"
            >
              View source{sourceLabel ? `: ${sourceLabel}` : ""}
            </a>
          )}
        </aside>
      </div>
    </article>
  );
}
