"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import type { Coordinates, Place } from "@/types/place";
import type { TravelMode } from "@/features/transport/lib/osrm";
import { roadKm } from "@/features/transport/lib/fare";
import { LUCKNOW_METRO_RED_LINE } from "@/lib/data/metro-stations.lucknow";
import { haversineDistanceKm } from "@/lib/geo/distance";
import { currentPosition, inIndia } from "@/lib/geo/position";
import { KdTree } from "@/lib/algo/kd-tree";
import { PageHead } from "@/components/brand/PageHead";
import { Skeleton } from "@/components/ui/Skeleton";
import { Icon } from "@/components/ui/Icon";
import type { MapRoute } from "@/features/map/components/MapView";
import { fetchRoute, fetchRoutes, type Route } from "./route";
import { HIGHWAY_KM, awayChoices, labelPoint, legEnds, metroChoice, metroTrip, pacedOnTheWay, rankChoices, roadChoices, walkChoice, type RouteChoice } from "./choices";
import { LiveNavigation, type NavFix } from "./LiveNavigation";
import { RouteChoices, fmtMin } from "./RouteChoices";
import { SpotField, type Spot } from "./SpotField";
import { loadHubs } from "./hubs";
import { firstSpots } from "./suggest";

/** Beyond this distance from the city centre, Lucknow's fares and metro don't apply. */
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
/** Without a signal, a new route is asked for this many times. */
const REPLAN_TRIES = 4;
const REPLAN_WAIT_MS = 5000;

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
  /** Where the traveller is, once known: suggestions start from here. */
  const [me, setMe] = useState<Coordinates | null>(null);
  /** Stations and airport around a traveller outside Lucknow. */
  const [hubs, setHubs] = useState<{ at: Coordinates; spots: Spot[] } | null>(null);
  /** Raised by every choice, so a slow location lookup never replaces a newer one. */
  const chosenAt = useRef({ from: 0, to: 0 });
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

  const suggestions = useMemo(() => [CHARBAGH, AIRPORT, ...spots].map((s) => ({ ...s, detail: "Lucknow" })), [spots]);
  const nearby = useMemo(() => new KdTree(suggestions, (s) => s.coordinates), [suggestions]);

  const away = from !== null && to !== null && (isOutside(from.coordinates) || isOutside(to.coordinates));
  const key = from && to ? `${inUrl(from.coordinates)}>${inUrl(to.coordinates)}` : "";
  const choices = found?.key === key ? found.choices : null;
  const ranked = useMemo(() => (choices ? rankChoices(choices) : []), [choices]);
  const chosen: RouteChoice | undefined = ranked.find((c) => c.id === picked) ?? ranked[0];

  const near = me ?? from?.coordinates ?? null;
  const nearAway = near && isOutside(near) ? near : null;
  const nearHubs = hubs && hubs.at === nearAway ? hubs.spots : [];

  useEffect(() => {
    if (!nearAway) return;
    let live = true;
    loadHubs(nearAway).then((found) => live && setHubs({ at: nearAway, spots: found }), () => {});
    return () => {
      live = false;
    };
  }, [nearAway]);

  // When the full screen closes, come back to the map, not to wherever the shorter page was scrolled.
  useEffect(() => {
    if (!navigating) return;
    const box = mapBox.current;
    return () => box?.scrollIntoView({ block: "center", behavior: "instant" });
  }, [navigating]);

  function put(end: End, spot: Spot) {
    chosenAt.current[end]++;
    (end === "from" ? setFrom : setTo)(spot);
    setPicked(firstPick);
    setPointing(null);
    setNote(null);
    // A trip needs a start: use where the traveller is, unless they choose another.
    if (end === "to" && !from && !spot.mine && !locating) locate("from");
  }

  function pointAt(end: End, at: Coordinates) {
    if (!inIndia(at)) return setNote("Yatranama finds routes inside India. Pick a point there.");
    const near = nearby.within(at, NEAR_KM).sort((a, b) => a.distanceKm - b.distanceKm)[0]?.item;
    put(end, near ?? { name: "Pinned point", coordinates: at });
  }

  function locate(end: End, quiet = false) {
    const turn = ++chosenAt.current[end];
    const stale = () => chosenAt.current[end] !== turn;
    setLocating(true);
    setNote(null);
    currentPosition()
      .then((coordinates) => {
        if (!inIndia(coordinates)) throw new Error("abroad");
        setMe(coordinates);
        if (stale()) return;
        (end === "from" ? setFrom : setTo)({ name: "My location", coordinates, mine: true });
        setPicked(firstPick);
      })
      .catch((e: Error) => {
        if (quiet || stale()) return;
        setNote(
          e.message === "abroad"
            ? "You seem to be outside India. Yatranama finds routes inside India, so type a start or tap the map."
            : e.message === "denied"
            ? "Location is blocked for this site. Allow it in your browser settings, type a start, or tap the map."
            : "Your device couldn't find its location. Turn on location (GPS), type a start, or tap the map.",
        );
      })
      .finally(() => setLocating(false));
  }

  // Start from where the traveller is. A "Directions" link promises that, so it asks for the location;
  // the plain page only uses it if the visitor has allowed it before, and asks once they choose where to go.
  const locateStart = useEffectEvent(async () => {
    if (givenFrom) return;
    if (givenTo) return locate("from");
    const allowed = await navigator.permissions?.query({ name: "geolocation" }).then((p) => p.state === "granted", () => false);
    if (allowed && chosenAt.current.from === 0) locate("from", true);
  });
  useEffect(() => {
    const t = setTimeout(() => void locateStart(), 0);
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
    const crowKm = roadKm(a, b);
    const canWalk = crowKm <= (mode === "walk" ? HIGHWAY_KM : MAX_WALK_KM);
    const trip = away ? null : metroTrip(a, b, hour);
    const streets: (Route | undefined)[] = [];
    let road: RouteChoice[] = [];
    let walk: RouteChoice | null = null;
    const show = () => live && setFound({ key, choices: [...road, ...(walk ? [walk] : []), ...(trip ? [metroChoice(trip, streets, a, b, hour)] : [])] });

    void (async () => {
      road = (away ? awayChoices : roadChoices)(await fetchRoutes(a, b, "drive", { alternatives: true }), b, hour);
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
  }, [from, to, key, mode, away]);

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
    for (let i = 0; i < REPLAN_TRIES; i++) {
      const route = await fetchRoute(at, now.to, now.by, heading);
      if (navRef.current !== now) return;
      // Mid-journey, the old route beats a straight-line guess.
      if (!route.estimated) return follow({ ...now, route: now.by === "drive" ? pacedOnTheWay(route, new Date().getHours()) : route });
      await new Promise((done) => setTimeout(done, REPLAN_WAIT_MS));
      if (navRef.current !== now) return;
    }
  }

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
    first: firstSpots(end, near, suggestions, nearAway && nearHubs, [from?.coordinates, to?.coordinates]),
    spots: [...nearHubs, ...suggestions],
    near: nearAway,
    onPick: (spot: Spot) => put(end, spot),
    onLocate: (end === "from" ? to : from)?.mine ? undefined : () => locate(end),
    onPoint: () => {
      chosenAt.current[end]++;
      setPointing(end);
      mapBox.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    },
  });

  return (
    <div className="flex flex-col gap-6">
      <div className={navigating ? "hidden lg:block" : undefined}>
        <PageHead title="Find your way" hi="रास्ता">
          <span className="hidden md:inline">Pick any two points in India and compare the ways between them: by road, on foot or by metro.</span>
        </PageHead>
      </div>

      {/* On a phone, navigation takes the whole screen: the next turn above, the map below. */}
      <div className={`${navigating ? "fixed inset-0 z-[60] flex flex-col gap-2 bg-ivory p-2 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:p-0 lg:pb-0 lg:static lg:z-auto lg:grid lg:bg-transparent lg:pt-0" : "grid grid-cols-1 gap-4"} lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:grid-rows-[auto_1fr] lg:gap-6`}>
        <div className={navigating ? "hidden" : "flex flex-col gap-3"}>
          <div className="flex items-center gap-2">
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <SpotField label="From" placeholder={locating ? "Finding you…" : "Any place in India"} {...field("from")} />
              <SpotField label="To" placeholder="Any place in India" {...field("to")} />
            </div>
            <button
              type="button"
              aria-label="Swap start and destination"
              onClick={() => {
                chosenAt.current.from++;
                chosenAt.current.to++;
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
          className={`relative scroll-mb-24 overflow-hidden border-sandstone-200 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:h-[75vh] ${navigating ? "order-1 min-h-0 flex-1 rounded-xl border lg:order-none lg:flex-none" : "h-[46vh] min-h-72 rounded-xl border"}`}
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
          {navFix && typeof navFix.kmh === "number" && (
            <p className="pointer-events-none absolute bottom-3 left-3 rounded-lg bg-white px-3 py-1.5 text-center text-xl font-bold leading-none tabular-nums text-navy-900 shadow-lift">
              {navFix.kmh}
              <span className="block text-xs font-normal">km/h</span>
            </p>
          )}
          {hint && !navigating && <p className="pointer-events-none absolute left-3 right-14 top-3 w-fit rounded-md bg-navy-950 px-3 py-2 text-sm font-semibold text-white">{hint}</p>}
        </div>

        <div className={`min-w-0 flex-col gap-4 lg:col-start-1 ${navigating ? "contents lg:flex" : "flex"}`}>
          {away && !navigating && chosen && chosen.km > HIGHWAY_KM && (
            <p className="text-ink">
              That is a long way by road. You can also{" "}
              <Link href="/transport" className="font-semibold underline underline-offset-4">see trains and flights</Link>.
            </p>
          )}
          {!navigating && chosen?.route.estimated && (
            <p role="alert" className="text-ink">Turn-by-turn directions are busy just now. The times and fares below still work; choose the destination again in a minute.</p>
          )}
          {key && !choices && !navigating && (
            <div role="status" aria-label="Finding routes" className="flex flex-col gap-2">
              <Skeleton className="h-24 w-full rounded-xl" />
              <Skeleton className="h-20 w-full rounded-xl" />
            </div>
          )}
          {route && !route.estimated && (nav || chosen) && (
            <div className={`flex-col gap-2 ${navigating ? "contents lg:flex" : "flex"}`}>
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
