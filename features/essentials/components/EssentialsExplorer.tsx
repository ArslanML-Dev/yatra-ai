"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.


import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { Coordinates } from "@/types/place";
import type { EssentialCategory, EssentialPOI } from "@/types/essentials";
import { useTrip } from "@/features/itinerary/trip/use-trip";
import { useGeolocation } from "@/lib/hooks/use-geolocation";
import { getEssentialsProvider } from "@/lib/providers/provider-registry";
import { loadSnapshot } from "@/lib/providers/snapshot-essentials-provider";
import { formatEssentialCategoryLabel } from "@/lib/utils/format";
import { EssentialsPicker } from "./EssentialsPicker";
import { EssentialCard } from "./EssentialCard";
import { StartPoint } from "./StartPoint";
import { MapErrorBoundary } from "@/features/map/components/MapErrorBoundary";
import { MapDataDate } from "@/components/ui/MapDataDate";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";

const MapView = dynamic(() => import("@/features/map/components/MapView").then((mod) => mod.MapView), {
  ssr: false,
  loading: () => <Skeleton className="h-full w-full" />,
});

const SEARCH_RADIUS_KM = 5;
/** How many places are listed and pinned at a time: enough to choose from, few enough to read on the map. */
const PAGE = 10;
const NO_PLACES: [] = [];

type QueryStatus = "idle" | "loading" | "ok" | "unreachable";

export function EssentialsExplorer({ initialCategory }: { initialCategory?: EssentialCategory }) {
  const { referencePoint, setReferencePoint, trip } = useTrip();
  const geolocation = useGeolocation();
  const [category, setCategory] = useState<EssentialCategory | null>(initialCategory ?? null);
  const [count, setCount] = useState(PAGE);
  const [results, setResults] = useState<EssentialPOI[]>([]);
  const [status, setStatus] = useState<QueryStatus>("idle");
  const [retryToken, setRetryToken] = useState(0);
  const [slowLoad, setSlowLoad] = useState(false);
  const [radiusUsedKm, setRadiusUsedKm] = useState<number | undefined>(undefined);

  const anchor: Coordinates | null =
    referencePoint?.coordinates ?? trip?.accommodationLocation?.coordinates ?? null;
  const anchorLabel = referencePoint?.label ?? trip?.accommodationLocation?.label ?? null;

  // Start downloading the city snapshot right away, while the visitor is
  // still deciding, so the first search answers instantly.
  useEffect(() => {
    void loadSnapshot();
  }, []);

  useEffect(() => {
    if (geolocation.status === "granted" && geolocation.coordinates) {
      setReferencePoint({
        kind: "geolocation",
        label: "your location",
        coordinates: geolocation.coordinates,
        capturedAt: new Date().toISOString(),
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geolocation.status, geolocation.coordinates]);

  useEffect(() => {
    // Preconditions not met — nothing to fetch. Handled directly in the
    // render below (no-anchor screen / "pick a category" empty state)
    // rather than via setState here, so this effect never needs to
    // synchronously update state just to represent "there's no query".
    if (!anchor || !category) return;

    let cancelled = false;
    // Small debounce so tapping through several kinds doesn't
    // fire a live network request per click. setStatus("loading") is
    // deliberately inside this callback, not synchronously in the effect
    // body, so the loading flag only flips once a query is actually
    // about to fire.
    const timer = setTimeout(async () => {
      if (cancelled) return;
      setStatus("loading");
      setSlowLoad(false);
      setRadiusUsedKm(undefined);
      const result = await getEssentialsProvider().findNearby(anchor, [category], SEARCH_RADIUS_KM);
      if (cancelled) return;
      setResults(result.results);
      setStatus(result.status);
      setRadiusUsedKm(result.radiusUsedKm);
    }, 150);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [anchor, category, retryToken]);

  // Inside Lucknow answers come from the city snapshot at once; elsewhere
  // the live sources are capped at 3 seconds (fallback-essentials-provider).
  // This note only shows if that live wait is under way.
  useEffect(() => {
    if (status !== "loading") return;
    const timer = setTimeout(() => setSlowLoad(true), 1500);
    return () => clearTimeout(timer);
  }, [status]);

  const shown = useMemo(() => (status === "ok" ? results.slice(0, count) : []), [status, results, count]);
  const here = useMemo(() => (anchor ? { coordinates: anchor, label: anchorLabel ?? "You" } : undefined), [anchor, anchorLabel]);

  function pick(next: EssentialCategory) {
    if (next === category) return;
    setCategory(next);
    setCount(PAGE);
    setResults([]);
    setStatus("loading");
    // Nothing to measure from yet: this tap is the moment to ask for the location.
    if (!anchor && geolocation.status === "idle") geolocation.requestLocation();
  }

  // On a phone the answers start below the picker, so bring them into view.
  const answers = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (category) answers.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [category, anchor]);

  const reach = radiusUsedKm ?? SEARCH_RADIUS_KM;

  return (
    <div>
      <EssentialsPicker value={category} onPick={pick} />
      <StartPoint
        here={referencePoint?.kind === "geolocation"}
        stay={trip?.accommodationLocation ? { name: trip.accommodationLocation.label, coordinates: trip.accommodationLocation.coordinates } : null}
        value={referencePoint?.kind === "geolocation" || !anchor ? null : { name: anchorLabel ?? "", coordinates: anchor }}
        locating={geolocation.status === "requesting"}
        error={geolocation.status === "denied" ? geolocation.error : geolocation.status === "unsupported" ? "This browser can't share a location." : null}
        onHere={geolocation.requestLocation}
        onSpot={(spot) => setReferencePoint({ kind: "place", label: spot.name, coordinates: spot.coordinates, capturedAt: new Date().toISOString() })}
      />
      <div ref={answers} className="scroll-mt-20 scroll-mb-24">
        {category && anchor && (
          <div className="mt-8 grid gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
            <div className="order-2 lg:order-1">
              <h2 aria-live="polite" className="text-[1.65rem] leading-tight text-navy-900">
                {formatEssentialCategoryLabel(category)} near {anchorLabel ?? "you"}
              </h2>
              {status === "loading" && (
                <div className="mt-4 grid gap-3">
                  {slowLoad && <p className="text-base text-ink-soft">Checking live map data for this area. This takes a few seconds at most.</p>}
                  <Skeleton className="h-20 w-full rounded-md" />
                  <Skeleton className="h-20 w-full rounded-md" />
                  <Skeleton className="h-20 w-full rounded-md" />
                </div>
              )}
              {status === "unreachable" && (
                <EmptyState
                  title="Couldn't reach live data"
                  description="This search needs OpenStreetMap's free service, and it didn't answer. Try again in a moment."
                  action={
                    <button type="button" onClick={() => setRetryToken((n) => n + 1)} className="min-h-12 rounded-md bg-navy-900 px-5 text-base font-semibold text-ivory">
                      Try again
                    </button>
                  }
                />
              )}
              {status === "ok" && results.length === 0 && (
                <EmptyState title="Nothing found nearby" description={`No matches within ${reach} km. Try another kind of place.`} />
              )}
              {shown.length > 0 && (
                <>
                  <p className="mt-1 text-base text-ink-soft">
                    {reach > SEARCH_RADIUS_KM && `Nothing within ${SEARCH_RADIUS_KM} km, so these are from further out. `}
                    {results.length > shown.length ? `The nearest ${shown.length} of ${results.length} within ${reach} km.` : `${results.length} within ${reach} km.`}
                  </p>
                  <ol className="long-list mt-2">
                    {shown.map((poi, i) => (
                      <EssentialCard key={poi.id} poi={poi} origin={anchor} number={i + 1} />
                    ))}
                  </ol>
                  {results.length > shown.length && (
                    <button type="button" onClick={() => setCount((n) => n + PAGE)} className="mt-4 min-h-12 rounded-md border-2 border-navy-900 px-5 text-lg font-semibold text-navy-900 hover:bg-sandstone-200">
                      Show {Math.min(PAGE, results.length - shown.length)} more
                    </button>
                  )}
                  <div className="mt-4"><MapDataDate /></div>
                </>
              )}
            </div>

            <div className="order-1 h-[44vh] overflow-hidden rounded-md lg:sticky lg:top-24 lg:order-2 lg:h-[calc(100dvh-8rem)]">
              <MapErrorBoundary>
                <MapView places={NO_PLACES} center={anchor} essentials={shown} numbered pin={here} />
              </MapErrorBoundary>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
