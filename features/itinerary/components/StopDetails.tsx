"use client";

import { useState } from "react";
import type { Place, PriceRange } from "@/types/place";
import type { EssentialCategory, EssentialPOI } from "@/types/essentials";
import { getEssentialsProvider } from "@/lib/providers/provider-registry";
import { MarketGuide } from "@/features/places/components/MarketGuide";
import { findsAt } from "@/lib/data/lucknow-finds";
import { closureOn, WEEKDAYS, weekdayOf } from "@/features/itinerary/trip/closures";
import { buildDirectionsHref } from "@/lib/geo/directions-url";
import { olaLink, RAPIDO_LINK, uberLink } from "@/features/transport/lib/ride-links";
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
export function StopDetails({ place, date, previousPlace }: { place: Place; date?: string; previousPlace?: Place }) {
  const [essentials, setEssentials] = useState<EssentialsState>({ status: "idle" });
  const closure = date ? closureOn(place, date) : null;
  const hours = place.openingHours?.weekdayText.join("; ");
  const price = place.priceRange ? PRICE_LABEL[place.priceRange] : undefined;
  const link = "rounded-lg border border-navy-900/20 px-3 py-1 text-xs font-medium text-navy-900 transition-colors hover:bg-sandstone-100";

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
    <div className="mt-2">
      {closure && date && (
        <p className="mb-1 text-xs font-medium text-saffron-600">
          {closure === "closed"
            ? `Closed on ${WEEKDAYS[weekdayOf(date)]}s`
            : `Reportedly closed on ${WEEKDAYS[weekdayOf(date)]}s (not verified) — confirm before you go`}
        </p>
      )}
      {findsAt(place.id).length > 0 && (
        <details className="mb-1 text-base">
          <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-navy-900 underline underline-offset-4">What to buy, and fair prices</summary>
          <div className="mt-2">
            <MarketGuide marketId={place.id} />
          </div>
        </details>
      )}
      <details
        className="text-xs text-ink-soft"
        onToggle={(e) => {
          if (e.currentTarget.open) void loadEssentials();
        }}
      >
        <summary className="cursor-pointer py-2.5 text-sm font-medium text-navy-900">Visit info &amp; rides</summary>
        <p className="mt-1.5">Hours: {hours ?? "not verified"}</p>
        <p>Ticket price: {price ?? "not verified"}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <a className={link} target="_blank" rel="noopener noreferrer" href={uberLink(place.coordinates, place.name)}>
            Uber
          </a>
          <a className={link} target="_blank" rel="noopener noreferrer" href={olaLink(place.coordinates, place.name, previousPlace?.coordinates)}>
            Ola
          </a>
          <a className={link} target="_blank" rel="noopener noreferrer" href={RAPIDO_LINK} title="Rapido has no public deep link — enter the drop in the app">
            Rapido
          </a>
        </div>
        <p className="mt-1 text-ink-soft">Links open each service; Rapido needs the drop entered by hand.</p>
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
    </div>
  );
}
