"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import type { Coordinates, Place } from "@/types/place";
import type { TravelMode } from "@/features/transport/lib/osrm";
import { roadKm } from "@/features/transport/lib/fare";
import { LUCKNOW_METRO_RED_LINE } from "@/lib/data/metro-stations.lucknow";
import { haversineDistanceKm } from "@/lib/geo/distance";
import { KdTree } from "@/lib/algo/kd-tree";
import { PageHead } from "@/components/brand/PageHead";
import { Skeleton } from "@/components/ui/Skeleton";
import { Icon } from "@/components/ui/Icon";
import type { MapRoute } from "@/features/map/components/MapView";
import { fetchRoute, fetchRoutes, type Route } from "./route";
import { labelPoint, legEnds, metroChoice, metroTrip, rankChoices, roadChoices, walkChoice, type RouteChoice } from "./choices";
import { LiveNavigation, type NavFix } from "./LiveNavigation";
import { RouteChoices, fmtMin } from "./RouteChoices";
import { SpotField, type Spot } from "./SpotField";

/** Beyond this distance from the city centre, a road route and ride quote make no sense. */
const OUTSIDE_CITY_KM = 50;
const CITY_CENTRE: Coordinates = { lat: 26.8467, lng: 80.9462 };
const CHARBAGH: Spot = { name: "Charbagh railway station", coordinates: { lat: 26.832, lng: 80.919 } };
const AIRPORT: Spot = { name: "Lucknow airport", coordinates: { lat: 26.76056, lng: 80.89028 } };
/** Walking is offered up to here, unless the page was opened for walking. */
const MAX_WALK_KM = 4;
/** A tap this close to a known place means that place. */
const NEAR_KM = 0.12;
/** The free routing server asks for no more than one request a second. */
const REQUEST_GAP_MS = 1100;

const MapView = dynamic(() => import("@/features/map/components/MapView").then((m) => m.MapView), {
  ssr: false,
  loading: () => <Skeleton className="h-full w-full" />,
});

/** One shared empty list: a new one each render would redraw the map's markers on every GPS fix. */
const NO_PLACES: Place[] = [];

type End = "from" | "to";
const pause = () => new Promise((done) => setTimeout(done, REQUEST_GAP_MS));
const isOutside = (c: Coordinates) => haversineDistanceKm(c, CITY_CENTRE) > OUTSIDE_CITY_KM;
const inUrl = (c: Coordinates) => `${c.lat.toFixed(5)},${c.lng.toFixed(5)}`;

/** The route map: pick two points, compare the ways between them, then navigate the one you choose. */
export function DirectionsView({ to: givenTo, from: givenFrom, mode, spots }: { to: Spot | null; from: Spot | null; mode: TravelMode; spots: Spot[] }) {
  /** A walking link opens on the walk; otherwise the best way is chosen. */
  const firstPick = mode === "walk" ? "walk" : null;
  const [from, setFrom] = useState<Spot | null>(givenFrom);
  const [to, setTo] = useState<Spot | null>(givenTo);
  const [locating, setLocating] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  /** The end that the next tap on the map sets. */
  const [pointing, setPointing] = useState<End | null>(null);
  const [found, setFound] = useState<{ key: string; choices: RouteChoice[] } | null>(null);
  const [picked, setPicked] = useState<string | null>(firstPick);
  const [navFix, setNavFix] = useState<NavFix | null>(null);
  /** The route being driven or walked: fixed at the start, replaced when you leave it. */
  const [nav, setNav] = useState<{ route: Route; by: TravelMode; to: Coordinates } | null>(null);
  const navRef = useRef(nav);
  const mapBox = useRef<HTMLDivElement>(null);
  const navigating = navFix !== null;

  const suggestions = useMemo(() => [CHARBAGH, AIRPORT, ...spots], [spots]);
  const nearby = useMemo(() => new KdTree(suggestions, (s) => s.coordinates), [suggestions]);

  const outside = from !== null && isOutside(from.coordinates);
  const key = from && to && !outside ? `${inUrl(from.coordinates)}>${inUrl(to.coordinates)}` : "";
  const choices = found?.key === key ? found.choices : null;
  const ranked = useMemo(() => (choices ? rankChoices(choices) : []), [choices]);
  const chosen: RouteChoice | undefined = ranked.find((c) => c.id === picked) ?? ranked[0];

  function put(end: End, spot: Spot) {
    (end === "from" ? setFrom : setTo)(spot);
    setPicked(firstPick);
    setPointing(null);
    setNote(null);
  }

  function pointAt(end: End, at: Coordinates) {
    if (isOutside(at)) return setNote("That point is outside Lucknow. Pick one closer to the city.");
    const near = nearby.within(at, NEAR_KM).sort((a, b) => a.distanceKm - b.distanceKm)[0]?.item;
    put(end, near ?? { name: "Pinned point", coordinates: at });
  }

  function locate(end: End) {
    if (!("geolocation" in navigator)) return setNote("This device can't share its location. Type a start or tap the map.");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setLocating(false);
        put(end, { name: "My location", coordinates: { lat: p.coords.latitude, lng: p.coords.longitude }, mine: true });
      },
      () => {
        setLocating(false);
        setNote("Yatra couldn't get your location. Allow it in your browser, type a start, or tap the map.");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }

  // Opened from a "Directions" link: start from where the traveller is, as that link promises.
  const locateStart = useEffectEvent(() => {
    if (givenTo && !givenFrom) locate("from");
  });
  useEffect(() => {
    const t = setTimeout(locateStart, 0);
    return () => clearTimeout(t);
  }, []);

  // Keep the link up to date, so a refresh or a shared link opens the same journey.
  useEffect(() => {
    const parts: string[] = [];
    if (to && !to.mine) parts.push(`to=${inUrl(to.coordinates)}`, `name=${encodeURIComponent(to.name)}`);
    if (from && !from.mine) parts.push(`from=${inUrl(from.coordinates)}`, `fromName=${encodeURIComponent(from.name)}`);
    if (mode === "walk") parts.push("mode=walk");
    window.history.replaceState(null, "", parts.length ? `/directions?${parts.join("&")}` : "/directions");
  }, [from, to, mode]);

  // Find the ways to go. The road comes first; walking and the metro's street legs follow, one request at a time.
  useEffect(() => {
    if (!from || !to || !key) return;
    let live = true;
    const [a, b] = [from.coordinates, to.coordinates];
    const hour = new Date().getHours();
    const canWalk = mode === "walk" || roadKm(a, b) <= MAX_WALK_KM;
    const trip = metroTrip(a, b, hour);
    const streets: (Route | undefined)[] = [];
    let road: RouteChoice[] = [];
    let walk: RouteChoice | null = null;
    const show = () => live && setFound({ key, choices: [...road, ...(walk ? [walk] : []), ...(trip ? [metroChoice(trip, streets, a, b, hour)] : [])] });

    void (async () => {
      road = roadChoices(await fetchRoutes(a, b, "drive", { alternatives: true }), b, hour);
      show();
      if (canWalk) {
        await pause();
        if (!live) return;
        walk = walkChoice(await fetchRoute(a, b, "walk"), b);
        show();
      }
      const ends = trip ? legEnds(trip.legs, a, b) : [];
      for (const [i, leg] of (trip?.legs ?? []).entries()) {
        if (leg.mode === "metro") continue;
        await pause();
        if (!live) return;
        streets[i] = await fetchRoute(ends[i].from, ends[i].to, leg.mode === "walk" ? "walk" : "drive");
        show();
      }
    })();
    return () => {
      live = false;
    };
  }, [from, to, key, mode]);

  function onFix(fix: NavFix | null) {
    setNavFix(fix);
    if (!fix) follow(null);
    else if (!navRef.current && chosen) follow({ route: chosen.route, by: chosen.by, to: chosen.headTo.coordinates });
  }

  function follow(next: typeof nav) {
    navRef.current = next;
    setNav(next);
  }

  /** Off the route: plan again from here, starting the way the traveller faces. */
  async function replan(at: Coordinates, heading: number | null) {
    const now = navRef.current;
    if (!now) return;
    const route = await fetchRoute(at, now.to, now.by, heading);
    // Mid-journey, the old route beats a straight-line guess.
    if (navRef.current === now && !route.estimated) follow({ ...now, route });
  }

  // On a phone, bring the map into view when navigation starts.
  useEffect(() => {
    if (navigating && window.matchMedia("(max-width: 1023px)").matches) mapBox.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [navigating]);

  const ends = useMemo(
    () => ({ from: from && { coordinates: from.coordinates, label: from.name }, to: to && { coordinates: to.coordinates, label: to.name } }),
    [from, to],
  );
  const mapRoutes = useMemo((): MapRoute[] => {
    if (nav) return [{ id: "nav", parts: [{ kind: nav.by === "walk" ? "walk" : "road", line: nav.route.line }] }];
    const lines = ranked.map((c) => c.parts.flatMap((p) => p.line));
    return ranked.map((c, i) => ({ id: c.id, parts: c.parts, label: fmtMin(c.minutes), labelAt: labelPoint(lines[i], lines.filter((_, j) => j !== i)) }));
  }, [nav, ranked]);

  const route = nav?.route ?? chosen?.route;
  const hint = pointing ? `Tap the map to set the ${pointing === "from" ? "start" : "destination"}` : !to ? "Tap the map to choose where you're going" : !from && !locating ? "Tap the map to choose your start" : null;

  function onTap(at: Coordinates) {
    const end = pointing ?? (!to ? "to" : !from ? "from" : null);
    if (end) pointAt(end, at);
  }

  const field = (end: End) => ({
    value: end === "from" ? from : to,
    spots: suggestions,
    onPick: (spot: Spot) => put(end, spot),
    onLocate: () => locate(end),
    onPoint: () => {
      setPointing(end);
      mapBox.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    },
  });

  return (
    <div className="flex flex-col gap-6">
      <div className={navigating ? "hidden lg:block" : undefined}>
        <PageHead title="Find your way" hi="रास्ता">
          <span className="hidden md:inline">Pick two points and compare the ways between them: by road, on foot or by metro.</span>
        </PageHead>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:grid-rows-[auto_1fr] lg:gap-6">
        <div className={navigating ? "hidden" : "flex flex-col gap-3"}>
          <div className="flex items-center gap-2">
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <SpotField label="From" placeholder={locating ? "Finding you…" : "Where are you starting?"} {...field("from")} />
              <SpotField label="To" placeholder="Where are you going?" {...field("to")} />
            </div>
            <button
              type="button"
              aria-label="Swap start and destination"
              onClick={() => {
                setFrom(to);
                setTo(from);
                setPicked(firstPick);
              }}
              disabled={!from && !to}
              className="flex h-12 w-11 shrink-0 items-center justify-center rounded-lg bg-sandstone-100 text-navy-900 hover:bg-sandstone-200 disabled:opacity-50"
            >
              <Icon name="up" />
              <Icon name="up" rotate={180} className="-ml-2 h-5 w-5" />
            </button>
          </div>
          <p role="status" className={note ? "text-ink" : "sr-only"}>
            {note ?? (locating ? "Finding your location" : "")}
          </p>
        </div>

        <div
          ref={mapBox}
          className={`relative scroll-mb-24 overflow-hidden rounded-xl border border-sandstone-200 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:h-[75vh] ${navigating ? "order-last h-[calc(100dvh-26rem)] min-h-60" : "h-[46vh] min-h-72"}`}
        >
          <MapView
            places={NO_PLACES}
            center={CITY_CENTRE}
            ends={ends}
            onMoveEnd={pointAt}
            onTap={onTap}
            routes={mapRoutes}
            chosen={nav ? "nav" : chosen?.id}
            onChoose={setPicked}
            follow={navFix ?? undefined}
          />
          {hint && !navigating && <p className="pointer-events-none absolute left-3 right-14 top-3 w-fit rounded-md bg-navy-950 px-3 py-2 text-sm font-semibold text-white">{hint}</p>}
        </div>

        <div className="flex min-w-0 flex-col gap-4 lg:col-start-1">
          {outside && (
            <div className="rounded-xl border border-sandstone-200 bg-white p-5 text-ink">
              <p className="font-display text-2xl text-navy-900">You&apos;re outside Lucknow</p>
              <p className="mt-1 text-ink-soft">
                You are about {Math.round(haversineDistanceKm(from.coordinates, CITY_CENTRE))} km from the city, too far for a ride quote. Take a train or a flight in, then start from where you arrive.
              </p>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                <Link href="/transport" className="min-h-11 rounded-xl bg-navy-900 px-4 py-2.5 text-center font-semibold text-ivory hover:bg-navy-800">Trains and flights to Lucknow</Link>
                <button type="button" onClick={() => put("from", CHARBAGH)} className="min-h-11 rounded-xl bg-sandstone-100 px-4 font-semibold text-navy-900 hover:bg-sandstone-200">Start from Charbagh station</button>
                <button type="button" onClick={() => put("from", AIRPORT)} className="min-h-11 rounded-xl bg-sandstone-100 px-4 font-semibold text-navy-900 hover:bg-sandstone-200">Start from the airport</button>
              </div>
            </div>
          )}
          {key && !choices && !navigating && (
            <div role="status" aria-label="Finding routes" className="flex flex-col gap-2">
              <Skeleton className="h-24 w-full rounded-xl" />
              <Skeleton className="h-20 w-full rounded-xl" />
            </div>
          )}
          {route && !route.estimated && (nav || chosen) && (
            <div className="flex flex-col gap-2">
              {!nav && chosen?.headTo.name && <p className="text-ink">Navigation takes you to {chosen.headTo.name} first.</p>}
              <LiveNavigation route={route} by={nav?.by ?? chosen!.by} destination={nav?.to ?? chosen!.headTo.coordinates} onFix={onFix} onReroute={replan} />
            </div>
          )}
          {!navigating && from && to && chosen && (
            <RouteChoices
              ranked={ranked}
              chosen={chosen.id}
              from={from}
              to={to}
              onChoose={setPicked}
              onStartFrom={(name) => {
                const station = LUCKNOW_METRO_RED_LINE.find((s) => s.name === name)!;
                put("from", { name: `${name} metro station`, coordinates: { lat: station.lat, lng: station.lng } });
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
