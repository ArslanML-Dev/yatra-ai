"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import type { Place } from "@/types/place";
import type { EssentialPOI } from "@/types/essentials";
import { getEssentialsProvider } from "@/lib/providers/provider-registry";
import { haversineDistanceKm } from "@/lib/geo/distance";
import { useTrip } from "@/features/itinerary/trip/use-trip";
import { Skeleton } from "@/components/ui/Skeleton";
import { STAY_AREAS, bookingLinks, type StayArea, type StayDates } from "../lib/areas";
import { stayAsAccommodation, stayStore, type Stay } from "../lib/stay";
import { CLASS_FILTERS, hotelClass, type HotelClass } from "../lib/hotel-class";
import type { PlaceCategory } from "@/types/place";
import wikimediaLoader from "@/lib/images/wikimedia-loader";
import { Icon } from "@/components/ui/Icon";
import type { IconName } from "@/components/ui/icon-paths";
import { MIN_DAYS_FOR_HOTEL } from "../lib/auto-pick";
import { useHotelPicks } from "../lib/use-hotel-picks";
import { StayCard } from "./StayCard";

/** Headings for the "close to" picker, in order. */
const SIGHT_GROUPS: { category: PlaceCategory; title: string; icon: IconName }[] = [
  { category: "heritage", title: "Heritage", icon: "monument" },
  { category: "shopping", title: "Markets & malls", icon: "bag" },
  { category: "parks", title: "Parks & gardens", icon: "tree" },
  { category: "riverfront_evening", title: "Riverfront", icon: "sunset" },
  { category: "culture", title: "Stadium, museums & zoo", icon: "masks" },
];

const MapView = dynamic(() => import("@/features/map/components/MapView").then((m) => m.MapView), {
  ssr: false,
  loading: () => <Skeleton className="h-full w-full" />,
});

const fmt = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** Average distance from an area to the places the traveller wants to see. */
function avgKm(area: StayArea, picks: Place[]): number {
  return picks.reduce((sum, p) => sum + haversineDistanceKm(area.center, p.coordinates), 0) / picks.length;
}

/**
 * Choose where to stay: by area, or by the sights you want to see (we rank
 * areas by distance to them). Real hotels in the chosen area come live from
 * OpenStreetMap; prices for your dates open on booking sites. "Stay here"
 * makes plans start from that hotel.
 */
export function HotelFinder({ places }: { places: Place[] }) {
  const sights = useMemo(() => places.filter((p) => p.category !== "food" && p.category !== "transport"), [places]);
  const placesById = useMemo(() => new Map(places.map((p) => [p.id, p])), [places]);
  const stay = useSyncExternalStore(stayStore.subscribe, stayStore.get, stayStore.getServer);
  const { trip, setAccommodationLocation } = useTrip();
  const picks = useHotelPicks(trip?.itinerary, placesById);
  const [picked, setPicked] = useState<string[]>([]);
  const [areaId, setAreaId] = useState(STAY_AREAS[0].id);
  const [dates, setDates] = useState<StayDates>({});
  const [hotels, setHotels] = useState<EssentialPOI[]>([]);
  const [status, setStatus] = useState<"loading" | "ok" | "unreachable">("loading");
  const [stars, setStars] = useState<"all" | HotelClass | "unrated">("all");

  const stayLabel = trip ? trip.accommodationLocation?.label : stay?.label;
  const pickedPlaces = sights.filter((s) => picked.includes(s.id));
  const ranked = useMemo(
    () => (pickedPlaces.length ? [...STAY_AREAS].sort((a, b) => avgKm(a, pickedPlaces) - avgKm(b, pickedPlaces)) : STAY_AREAS),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [picked],
  );
  const area = STAY_AREAS.find((a) => a.id === areaId) ?? STAY_AREAS[0];

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setStatus("loading");
      const result = await getEssentialsProvider().findNearby(area.center, ["hotel"], 2);
      if (cancelled) return;
      setHotels(result.results.slice(0, 60));
      setStatus(result.status);
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [area]);

  function chooseStay(next: Stay) {
    stayStore.set(next);
    if (trip) setAccommodationLocation(stayAsAccommodation(next));
  }

  function togglePick(id: string) {
    setPicked((prev) => {
      const next = prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id];
      const chosen = sights.filter((s) => next.includes(s.id));
      if (chosen.length) setAreaId([...STAY_AREAS].sort((a, b) => avgKm(a, chosen) - avgKm(b, chosen))[0].id);
      return next;
    });
  }

  const rated = hotels.map((h) => ({ h, cls: hotelClass(h.name, h.stars, h.kind) }));
  const shownHotels = rated.filter(({ cls }) => stars === "all" || (stars === "unrated" ? cls.stars === null : cls.stars === stars));
  const countOf = (id: (typeof CLASS_FILTERS)[number]["id"]) =>
    id === "all" ? rated.length : rated.filter(({ cls }) => (id === "unrated" ? cls.stars === null : cls.stars === id)).length;

  const input = "min-h-12 rounded-xl border border-sandstone-300 bg-ivory px-3 text-ink outline-none focus:border-saffron-500";

  return (
    <div className="flex flex-col gap-10">
      {trip && trip.itinerary.days.length >= MIN_DAYS_FOR_HOTEL && (
        <StayCard
          stay={trip.accommodationLocation}
          picks={picks}
          noHotel={Boolean(trip.noHotel)}
          onChoose={(p) => chooseStay({ label: p.hotel.name, coordinates: p.hotel.coordinates })}
          onNone={() => setAccommodationLocation(null)}
        />
      )}
      {!trip && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-navy-900 p-5 text-ivory">
          <p className="max-w-xl">Plan a trip and Yatranama picks the hotel for you, close to the places in your plan. You can still change it.</p>
          <Link href="/plan" className="flex min-h-11 items-center rounded-xl bg-[#ffffff] px-5 font-semibold text-[#14171a]">Plan my trip</Link>
        </div>
      )}
      {!trip && stay && (
        <p className="rounded-2xl border border-leaf-600/30 bg-leaf-600/10 p-4 text-ink">
          You&rsquo;re staying at <strong>{stay.label}</strong>. New plans start from here.{" "}
          <button type="button" onClick={() => stayStore.set(null)} className="min-h-11 font-semibold text-saffron-600 underline-offset-2 hover:underline">
            Remove
          </button>
        </p>
      )}

      <h2 className="font-display text-h3 text-navy-900">Or choose one yourself</h2>
      <details className="rounded-2xl border border-sandstone-200 bg-white p-4">
        <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-navy-900">Sort areas by the places I want to see</summary>
        <p className="mt-1 text-ink-soft">Tap the places you plan to visit. We&rsquo;ll suggest the best area.</p>
        <div className="mt-4 flex flex-col gap-5">
          {SIGHT_GROUPS.map((g) => {
            const inGroup = sights.filter((s) => s.category === g.category);
            if (!inGroup.length) return null;
            return (
              <div key={g.category}>
                <h3 className="flex items-center gap-2 text-sm font-bold text-navy-700">
                  <Icon name={g.icon} /> {g.title}
                </h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {inGroup.map((s) => {
                    const img = s.images[0];
                    const on = picked.includes(s.id);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => togglePick(s.id)}
                        className={`flex min-h-11 items-center gap-2 rounded-full py-1 pl-1 pr-4 text-sm font-semibold transition-colors ${on ? "bg-navy-900 text-ivory" : "bg-sandstone-100 text-ink hover:bg-sandstone-200"}`}
                      >
                        {img ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={wikimediaLoader({ src: img.url, width: 330 })} alt="" loading="lazy" onError={(e) => (e.currentTarget.style.visibility = "hidden")} className="h-9 w-9 rounded-full bg-white/60 object-cover" />
                        ) : (
                          <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/60"><Icon name={g.icon} /></span>
                        )}
                        {on && <Icon name="check" className="h-4 w-4" />}
                        {s.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </details>

      <section aria-labelledby="which-area">
        <h3 id="which-area" className="font-display text-xl text-navy-900">Pick an area</h3>
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {ranked.map((a, i) => (
            <button
              key={a.id}
              type="button"
              onClick={() => setAreaId(a.id)}
              aria-pressed={a.id === areaId}
              className={`flex flex-col rounded-2xl border-2 p-5 text-left transition-colors ${a.id === areaId ? "border-saffron-500 bg-white shadow-soft" : "border-sandstone-200 bg-white hover:border-saffron-300"}`}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="font-display text-lg text-navy-900">{a.name}</span>
                {pickedPlaces.length > 0 && i === 0 && <span className="rounded-lg bg-saffron-500 px-2 py-0.5 text-xs font-bold text-board-ink">Best match</span>}
              </span>
              <span className="mt-1 text-sm text-ink-soft">{a.vibe}</span>
              <span className="mt-2 text-sm text-ink">Good for: {a.goodFor}</span>
              {pickedPlaces.length > 0 && <span className="mt-1 text-sm font-semibold text-leaf-600">~{avgKm(a, pickedPlaces).toFixed(1)} km from your picks</span>}
              <span className="mt-3 flex flex-wrap gap-2">
                {a.prices.map((p) => (
                  <span key={p.tier} className="rounded-lg bg-sandstone-100 px-2.5 py-1 text-xs text-ink">
                    {p.tier}: {fmt(p.low)}–{fmt(p.high)}
                  </span>
                ))}
              </span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-ink-soft">Typical per-night prices estimated by Yatranama. Check live prices for your dates below.</p>
      </section>

      <section aria-labelledby="hotels-in" className="flex flex-col gap-4">
        <h3 id="hotels-in" className="font-display text-xl text-navy-900">Hotels in {area.name}</h3>
        <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-sandstone-200 bg-white p-4">
          <label className="flex flex-col gap-1 text-sm font-semibold text-ink">
            Check-in
            <input type="date" value={dates.checkin ?? ""} onChange={(e) => setDates((d) => ({ ...d, checkin: e.target.value }))} className={input} />
          </label>
          <label className="flex flex-col gap-1 text-sm font-semibold text-ink">
            Check-out
            <input type="date" value={dates.checkout ?? ""} onChange={(e) => setDates((d) => ({ ...d, checkout: e.target.value }))} className={input} />
          </label>
          <div className="flex flex-wrap gap-2">
            {bookingLinks(area.name.split(" (")[0], dates).map((l) => (
              <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center rounded-xl bg-navy-900 px-4 text-sm font-semibold text-ivory">
                Live prices on {l.label} ↗
              </a>
            ))}
          </div>
        </div>

        <div role="group" aria-label="Hotel class" className="flex flex-wrap gap-2">
          {CLASS_FILTERS.map((f) => (
            <button
              key={String(f.id)}
              type="button"
              aria-pressed={stars === f.id}
              onClick={() => setStars(f.id)}
              className={`min-h-11 rounded-lg px-4 text-sm font-semibold ${stars === f.id ? "bg-navy-900 text-ivory" : "bg-sandstone-100 text-ink hover:bg-sandstone-200"}`}
            >
              {f.label}
              {status === "ok" && <span className="ml-1 opacity-70">({countOf(f.id)})</span>}
            </button>
          ))}
        </div>
        <p className="-mt-2 text-xs text-ink-soft">
          Stars come from OpenStreetMap where recorded, otherwise the typical class for that hotel chain. Check the official rating on the booking site.
        </p>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.1fr]">
          <ul className="long-list flex max-h-[60vh] flex-col gap-2 overflow-y-auto">
            {status === "loading" && [0, 1, 2].map((i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />)}
            {status === "unreachable" && (
              <li className="rounded-xl border border-sandstone-200 bg-white p-4 text-sm text-ink-soft">
                Couldn&rsquo;t load the live hotel list right now. Use the booking links above, or{" "}
                <button type="button" onClick={() => chooseStay({ label: area.name, coordinates: area.center })} className="font-semibold text-saffron-600 underline">
                  stay in {area.name}
                </button>
                .
              </li>
            )}
            {status === "ok" && shownHotels.length === 0 && (
              <li className="text-sm text-ink-soft">{hotels.length ? "No hotels of this class mapped here. Try another class or area." : "No hotels mapped here yet. Try the booking links above."}</li>
            )}
            {status === "ok" &&
              shownHotels.map(({ h, cls }) => (
                <li key={h.id} className="flex items-center justify-between gap-3 rounded-xl border border-sandstone-200 bg-white p-3">
                  {h.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={h.photo} alt={`Photo of ${h.name}`} loading="lazy" className="h-18 w-18 shrink-0 rounded-lg object-cover" />
                  ) : (
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-sandstone-100 text-navy-700"><Icon name="bed" className="h-6 w-6" /></span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-display text-base text-navy-900">{h.name}</span>
                    <span className="text-sm font-semibold text-saffron-600">
                      {cls.stars ? (cls.stars === 2 ? "Budget" : `${cls.stars}-star`) : "Not rated"}
                      {cls.basis === "brand" && <span className="font-normal text-ink-soft"> · typical for the brand</span>}
                    </span>
                    <span className="text-sm text-ink-soft">{h.distanceKm.toFixed(1)} km from {area.name.split(" (")[0]} centre</span>
                    <a href={`https://www.google.com/travel/search?q=${encodeURIComponent(`${h.name} Lucknow`)}`} target="_blank" rel="noopener noreferrer" className="block text-sm font-semibold text-saffron-600 underline-offset-2 hover:underline">
                      See live price ↗
                    </a>
                  </span>
                  <button
                    type="button"
                    onClick={() => chooseStay({ label: h.name, coordinates: h.coordinates })}
                    className={`min-h-11 shrink-0 rounded-lg px-4 text-sm font-semibold ${stayLabel === h.name ? "bg-leaf-600 text-board-ink" : "bg-saffron-500 text-board-ink"}`}
                  >
                    {stayLabel === h.name ? "Staying" : "Stay here"}
                  </button>
                </li>
              ))}
          </ul>
          <div className="h-[60vh] min-h-80 overflow-hidden rounded-2xl border border-sandstone-200">
            <MapView places={pickedPlaces} center={area.center} essentials={status === "ok" ? shownHotels.map((x) => x.h) : []} radiusKm={2} />
          </div>
        </div>
      </section>

      {!trip && stay && (
        <Link href="/plan" className="flex min-h-14 items-center justify-center rounded-2xl bg-navy-900 text-lg font-semibold text-ivory">
          Plan my days from {stay.label}
        </Link>
      )}
    </div>
  );
}
