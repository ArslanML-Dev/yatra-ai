"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import type { Coordinates, Place } from "@/types/place";
import type { TravelMode } from "@/features/transport/lib/osrm";
import { fareRanges } from "@/features/transport/lib/fare";
import { Skeleton } from "@/components/ui/Skeleton";
import { fetchRoute, type Route } from "./route";
import { LiveNavigation, type NavFix } from "./LiveNavigation";
import { DoorToDoorCard } from "./DoorToDoorCard";
import { haversineDistanceKm } from "@/lib/geo/distance";

/** Beyond this distance from the city centre, a road route and ride quote make no sense. */
const OUTSIDE_CITY_KM = 50;
const CITY_CENTRE: Coordinates = { lat: 26.8467, lng: 80.9462 };
const CHARBAGH: Coordinates = { lat: 26.832, lng: 80.919 };
const AIRPORT: Coordinates = { lat: 26.76056, lng: 80.89028 };

const MapView = dynamic(() => import("@/features/map/components/MapView").then((m) => m.MapView), {
  ssr: false,
  loading: () => <Skeleton className="h-full w-full" />,
});

/** One shared empty list: a new one each render would redraw the map's markers on every GPS fix. */
const NO_PLACES: Place[] = [];

const fmtKm = (n: number) => `${n < 10 ? n.toFixed(1) : Math.round(n)} km`;
const fmtMin = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`);

/** Directions on Yatra's own map: the road route, time, fair fares and live navigation. */
export function DirectionsView({ to, from: given, name, mode: initialMode }: { to: Coordinates; from: Coordinates | null; name: string; mode: TravelMode }) {
  const [mode, setMode] = useState<TravelMode>(initialMode);
  const [from, setFrom] = useState<Coordinates | null>(given);
  const [locating, setLocating] = useState(!given);
  const [found, setFound] = useState<{ key: string; route: Route } | null>(null);
  const awayKm = from ? haversineDistanceKm(from, CITY_CENTRE) : 0;
  const outside = awayKm > OUTSIDE_CITY_KM;
  const key = from && !outside ? `${from.lat},${from.lng}>${to.lat},${to.lng}:${mode}` : "";
  const [navFix, setNavFix] = useState<NavFix | null>(null);
  const pin = useMemo(() => ({ coordinates: to, label: name }), [to, name]);
  /** Direction of travel when a new route is planned on the move. */
  const facing = useRef<number | null>(null);
  const mapBox = useRef<HTMLDivElement>(null);
  const navigating = navFix !== null;
  const onTheMove = useRef(false);
  useEffect(() => {
    onTheMove.current = navigating;
  }, [navigating]);
  // On a phone the map sits below the steps: bring it into view when navigation starts.
  useEffect(() => {
    if (navigating && window.matchMedia("(max-width: 1023px)").matches) mapBox.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [navigating]);
  // While re-planning mid-navigation, keep showing the last route.
  const route = found?.key === key ? found.route : navFix ? (found?.route ?? null) : null;

  useEffect(() => {
    if (given) return;
    if (!("geolocation" in navigator)) {
      const t = setTimeout(() => setLocating(false), 0);
      return () => clearTimeout(t);
    }
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setFrom({ lat: p.coords.latitude, lng: p.coords.longitude });
        setLocating(false);
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }, [given]);

  useEffect(() => {
    if (!from || outside) return;
    let live = true;
    void fetchRoute(from, to, mode, facing.current).then((r) => {
      // Mid-journey, the old route beats a straight-line guess.
      if (live && !(r.estimated && onTheMove.current)) setFound({ key, route: r });
    });
    return () => {
      live = false;
    };
  }, [from, to, mode, key, outside]);

  function replan(at: Coordinates, heading: number | null) {
    facing.current = heading;
    setFrom(at);
  }

  const tab = (m: TravelMode, label: string) => (
    <button
      type="button"
      onClick={() => setMode(m)}
      aria-pressed={mode === m}
      className={`min-h-11 flex-1 rounded-xl px-4 font-semibold transition-colors ${mode === m ? "bg-navy-900 text-white" : "bg-sandstone-100 text-navy-900 hover:bg-sandstone-200"}`}
    >
      {label}
    </button>
  );

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1.3fr]">
      <div className="flex flex-col gap-5">
        <div>
          <h1 className="font-display text-[clamp(1.9rem,6vw,2.6rem)] leading-tight text-navy-900">{name}</h1>
          <p className="mt-1 text-ink-soft">{from === CHARBAGH ? "From Charbagh station" : from === AIRPORT ? "From the airport" : given && from === given ? "From your previous stop" : from ? "From where you are now" : "Starting point needed"}</p>
        </div>
        <div className="flex gap-2">
          {tab("drive", "By road")}
          {tab("walk", "On foot")}
        </div>

        {locating && <Skeleton className="h-24 w-full rounded-2xl" />}
        {!locating && !from && (
          <p className="rounded-2xl border border-sandstone-200 bg-white p-5 text-ink">
            Allow location access to see the route from where you are. You can still see the destination on the map.
          </p>
        )}
        {outside && (
          <div className="rounded-2xl border border-sandstone-200 bg-white p-5 text-ink">
            <p className="font-display text-2xl text-navy-900">You&apos;re outside Lucknow</p>
            <p className="mt-1 text-ink-soft">You are about {Math.round(awayKm)} km from the city, too far for a ride quote. Take a train or a flight in, then start from where you arrive.</p>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <Link href="/transport" className="min-h-11 rounded-xl bg-navy-900 px-4 py-2.5 text-center font-semibold text-white hover:bg-navy-800">Trains and flights to Lucknow</Link>
              <button type="button" onClick={() => setFrom(CHARBAGH)} className="min-h-11 rounded-xl bg-sandstone-100 px-4 font-semibold text-navy-900 hover:bg-sandstone-200">Start from Charbagh station</button>
              <button type="button" onClick={() => setFrom(AIRPORT)} className="min-h-11 rounded-xl bg-sandstone-100 px-4 font-semibold text-navy-900 hover:bg-sandstone-200">Start from the airport</button>
            </div>
          </div>
        )}
        {from && !outside && !route && <Skeleton className="h-24 w-full rounded-2xl" />}
        {route && (
          <div className="rounded-2xl border border-sandstone-200 bg-white p-5">
            <p className="font-display text-3xl text-navy-900">
              {fmtMin(route.minutes)} <span className="text-xl text-ink-soft">· {fmtKm(route.km)}</span>
            </p>
            <p className="mt-1 text-sm text-ink-soft">
              {route.estimated ? "Straight-line estimate: the road router didn't answer." : mode === "drive" ? "Road route, without live traffic." : "Walking route."}
            </p>
            {mode === "drive" && (
              <ul className="mt-4 flex flex-col divide-y divide-sandstone-100">
                {fareRanges(route.km).map((f) => (
                  <li key={f.mode} className="flex items-baseline justify-between gap-3 py-2">
                    <span>
                      <span className="font-semibold text-navy-900">{f.mode}</span>
                      <span className="block text-xs text-ink-soft">{f.note}</span>
                    </span>
                    <span className="font-semibold text-navy-900">₹{f.low}–{f.high}</span>
                  </li>
                ))}
                <li className="pt-2 text-xs text-ink-soft">Fair-price estimates. A quote well above the range is a red flag: say no and ask another driver.</li>
              </ul>
            )}
          </div>
        )}

        {from && route && !navigating && <DoorToDoorCard from={from} to={to} />}

        {route && !route.estimated && <LiveNavigation route={route} by={mode} destination={to} onFix={setNavFix} onReroute={replan} />}
      </div>

      <div ref={mapBox} className={`scroll-mb-24 overflow-hidden rounded-2xl border border-sandstone-200 lg:sticky lg:top-24 lg:h-[70vh] ${navigating ? "h-[calc(100dvh-26rem)] min-h-60" : "h-[60vh] min-h-80"}`}>
        <MapView places={NO_PLACES} center={to} pin={pin} route={route?.line} follow={navFix ?? undefined} />
      </div>
    </div>
  );
}
