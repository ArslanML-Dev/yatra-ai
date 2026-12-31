"use client";

import { useState } from "react";
import type { Place, PriceRange } from "@/types/place";
import type { EssentialCategory, EssentialPOI } from "@/types/essentials";
import { getEssentialsProvider } from "@/lib/providers/provider-registry";
import { MarketGuide } from "@/features/places/components/MarketGuide";
import { findsAt } from "@/lib/data/lucknow-finds";
import { closureOn, WEEKDAYS, weekdayOf } from "@/features/itinerary/trip/closures";
import { buildDirectionsHref } from "@/lib/geo/directions-url";
import { RideButtons } from "@/features/transport/components/RideButtons";
import { ElsewhereLinks } from "@/features/places/components/ElsewhereLinks";
import { useTrip } from "@/features/itinerary/trip/use-trip";
import { openDuring, PHASE_REPRESENTATIVE_HOUR, type RhythmPhase } from "@/features/itinerary/engine/day-rhythm";
import { clock, NOT_CONFIRMED } from "@/lib/places/hours";
import { formatEssentialCategoryLabel } from "@/lib/utils/format";

const ESSENTIALS: EssentialCategory[] = ["atm", "toilet", "pharmacy", "hospital"];
const ESSENTIALS_RADIUS_KM = 1;

const PRICE_LABEL: Partial<Record<PriceRange, string>> = {
  free: "Free entry",
  "₹": "Low cost (₹)",
  "₹₹": "Mid-range (₹₹)",
  "₹₹₹": "Expensive (₹₹₹)",
};

type EssentialsState = { status: "idle" | "loading" | "unreachable" } | { status: "ok"; nearest: EssentialPOI[] };

/** Visit info for one stop: hours, ticket price, closing-day warning,
 * ride links and nearby essentials (loaded only when opened). */
export function StopDetails({ place, date, phase, previousPlace }: { place: Place; date?: string; phase?: RhythmPhase; previousPlace?: Place }) {
  const [essentials, setEssentials] = useState<EssentialsState>({ status: "idle" });
  const closure = date ? closureOn(place, date) : null;
  const hours = place.openingHours?.weekdayText.join(". ") ?? NOT_CONFIRMED;
  const wrongHour = !closure && phase && !openDuring(place, phase);
  const price = place.priceRange ? PRICE_LABEL[place.priceRange] : undefined;
  const { trip } = useTrip();
  // The first stop of a day is reached from the hotel.
  const stay = trip?.accommodationLocation;
  const from = previousPlace ?? (stay ? { name: stay.label, coordinates: stay.coordinates } : undefined);

  async function loadEssentials() {
    // Retry after a failure (reopening the panel), never while loading or after success.
    if (essentials.status === "loading" || essentials.status === "ok") return;
    setEssentials({ status: "loading" });
    const res = await getEssentialsProvider()
      .findNearby(place.coordinates, ESSENTIALS, ESSENTIALS_RADIUS_KM)
      .catch(() => null);
    if (res?.status !== "ok") return setEssentials({ status: "unreachable" });
    // Results come nearest-first; keep the nearest of each kind.
    const nearest = ESSENTIALS.map((c) => res.results.find((r) => r.category === c)).filter((r): r is EssentialPOI => Boolean(r));
    setEssentials({ status: "ok", nearest });
  }

  return (
    <>
      <p className="order-first basis-full text-sm text-ink-soft">{place.openingHours ? `Open: ${hours}` : hours}</p>
      {wrongHour && (
        <p className="order-first basis-full text-sm font-medium text-red-700">
          Planned for about {clock(PHASE_REPRESENTATIVE_HOUR[phase])}, when it may be shut. Move it earlier or later.
        </p>
      )}
      {closure && date && (
        <p className="order-first basis-full text-sm font-medium text-saffron-600">
          {closure === "closed"
            ? `Closed on ${WEEKDAYS[weekdayOf(date)]}s`
            : `Reportedly closed on ${WEEKDAYS[weekdayOf(date)]}s (not verified) — confirm before you go`}
        </p>
      )}
      {findsAt(place.id).length > 0 && (
        <details className="text-base open:basis-full">
          <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-navy-900 underline underline-offset-4">What to buy, and fair prices</summary>
          <div className="mt-2">
            <MarketGuide marketId={place.id} />
          </div>
        </details>
      )}
      <details
        className="text-sm text-ink-soft open:basis-full"
        onToggle={(e) => {
          if (e.currentTarget.open) void loadEssentials();
        }}
      >
        <summary className="min-h-11 cursor-pointer py-2.5 text-base font-medium text-navy-900">Visit info &amp; rides</summary>
        {place.openingHours && (
          <p className="mt-1.5">
            Hours from <a href={place.openingHours.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{place.openingHours.source}</a>
            {place.openingHours.status === "reported" && " (not official)"}. {place.openingHours.note}
          </p>
        )}
        <p>Ticket price: {price ?? "not verified"}</p>
        <div className="mt-3">
          <RideButtons to={place} from={from} />
        </div>
        <div className="mt-4">
          <ElsewhereLinks place={place} />
        </div>
        <div className="mt-2">
          <p className="font-medium text-navy-900">Nearby essentials (within {ESSENTIALS_RADIUS_KM} km)</p>
          {essentials.status === "loading" && <p>Looking nearby…</p>}
          {essentials.status === "unreachable" && <p>Couldn&rsquo;t reach the map data right now. Close and reopen this panel to try again.</p>}
          {essentials.status === "ok" && essentials.nearest.length === 0 && <p>None found in OpenStreetMap within {ESSENTIALS_RADIUS_KM} km.</p>}
          {essentials.status === "ok" && (
            <ul className="mt-1 flex flex-col gap-0.5">
              {essentials.nearest.map((poi) => (
                <li key={poi.id}>
                  {formatEssentialCategoryLabel(poi.category)}:{" "}
                  <a
                    className="text-saffron-600 underline"
                    target="_blank"
                    rel="noopener noreferrer"
                    href={buildDirectionsHref(poi.coordinates, place.coordinates, "walking", poi.name)}
                  >
                    {poi.name}
                  </a>{" "}
                  · {(poi.distanceKm * 1000).toFixed(0)} m
                </li>
              ))}
            </ul>
          )}
        </div>
      </details>
    </>
  );
}
