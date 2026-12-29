"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import type { Place } from "@/types/place";
import { haversineDistanceKm } from "@/lib/geo/distance";
import { tripDayDate } from "@/features/itinerary/trip/auto-checks";
import { useTrip } from "@/features/itinerary/trip/use-trip";
import { Skeleton } from "@/components/ui/Skeleton";
import { STAY_AREAS, bookingLinks, hotelOnGoogle, type StayArea, type StayDates } from "../lib/areas";
import { stayAsAccommodation, stayStore, type Stay } from "../lib/stay";
import { CLASS_FILTERS, classLabel, hotelClass, type HotelClass } from "../lib/hotel-class";
import type { PlaceCategory } from "@/types/place";
import wikimediaLoader from "@/lib/images/wikimedia-loader";
import { formatDay } from "@/lib/utils/format";
import { toast } from "@/components/ui/Toasts";
import { Icon } from "@/components/ui/Icon";
import type { IconName } from "@/components/ui/icon-paths";
import { MIN_DAYS_FOR_HOTEL } from "../lib/auto-pick";
import { useHotelPicks, useHotels } from "../lib/use-hotel-picks";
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

/** How far from its centre a stay area reaches. */
const AREA_KM = 3;

const fmt = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** Average distance from an area to the places the traveller wants to see. */
function avgKm(area: StayArea, picks: Place[]): number {
  return picks.reduce((sum, p) => sum + haversineDistanceKm(area.center, p.coordinates), 0) / picks.length;
}

/**
 * Choose where to stay: by area, or by the sights you want to see (we rank
 * areas by distance to them). Hotels come from OpenStreetMap and Overture
 * Maps; prices for your dates open on booking sites. "Stay here"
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
  const [typed, setDates] = useState<StayDates>({});
  const list = useHotels();
  const [stars, setStars] = useState<"all" | HotelClass | "unrated">("all");

  // The trip already says when it starts and ends, so nobody types those dates again.
  const dates: StayDates = trip?.startDate
    ? { checkin: trip.startDate, checkout: tripDayDate(trip.startDate, Math.max(2, trip.itinerary.days.length)), ...typed }
    : typed;
  const stayLabel = trip ? trip.accommodationLocation?.label : stay?.label;
  const pickedPlaces = sights.filter((s) => picked.includes(s.id));
  const ranked = useMemo(
    () => (pickedPlaces.length ? [...STAY_AREAS].sort((a, b) => avgKm(a, pickedPlaces) - avgKm(b, pickedPlaces)) : STAY_AREAS),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [picked],
  );
  const area = STAY_AREAS.find((a) => a.id === areaId) ?? STAY_AREAS[0];

  function chooseStay(next: Stay) {
    stayStore.set(next);
    if (trip) setAccommodationLocation(stayAsAccommodation(next));
    toast(trip ? `${next.label} is your hotel now. Your trip and budget are updated.` : `${next.label} is saved. Your next plan starts from here.`);
  }

  function togglePick(id: string) {
    setPicked((prev) => {
      const next = prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id];
      const chosen = sights.filter((s) => next.includes(s.id));
      if (chosen.length) setAreaId([...STAY_AREAS].sort((a, b) => avgKm(a, chosen) - avgKm(b, chosen))[0].id);
      return next;
    });
  }

  const status = !list ? "loading" : list.hotels.length ? "ok" : "unreachable";
  // Every hotel in the city, nearest to the chosen area first. "All" keeps to the area; a class looks everywhere.
  const rated = useMemo(
    () =>
      (list?.hotels ?? [])
        .map((h) => ({ h, cls: hotelClass(h.name, h.stars, h.kind), km: haversineDistanceKm(area.center, h.coordinates) }))
        .sort((x, y) => x.km - y.km),
    [list, area],
  );
  const fits = (id: (typeof CLASS_FILTERS)[number]["id"]) =>
    rated.filter(({ cls, km }) => (id === "all" ? km <= AREA_KM : id === "unrated" ? cls.stars === null : cls.stars === id));
  const shownHotels = fits(stars).slice(0, 60);
  const areaName = area.name.split(" (")[0];

  const input = "min-h-12 rounded-xl border border-sandstone-300 bg-ivory px-3 text-ink outline-none focus:border-saffron-500";

  return (
    <div className="flex flex-col gap-10">
      {trip && trip.itinerary.days.length >= MIN_DAYS_FOR_HOTEL && (
        <StayCard
          stay={trip.accommodationLocation}
          picks={picks}
          noHotel={Boolean(trip.noHotel)}
          onChoose={(h) => chooseStay({ label: h.name, coordinates: h.coordinates })}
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
      <details className="group rounded-2xl border border-sandstone-200 bg-white p-4">
        <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-3 font-semibold text-navy-900">
          Sort areas by the places I want to see
          <span aria-hidden="true" className="mr-1 h-2.5 w-2.5 shrink-0 rotate-45 border-b-2 border-r-2 border-current transition-transform group-open:-rotate-[135deg]" />
        </summary>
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
              onClick={() => {
                setAreaId(a.id);
                // The areas fill a phone screen; go straight to the hotels in the one tapped.
                document.getElementById("all-hotels")?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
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

      <section id="all-hotels" aria-labelledby="hotels-in" className="flex scroll-mt-24 flex-col gap-4">
        <h3 id="hotels-in" className="font-display text-xl text-navy-900">{stars === "all" ? `Hotels in ${area.name}` : `${CLASS_FILTERS.find((f) => f.id === stars)!.label} hotels in Lucknow, nearest to ${areaName} first`}</h3>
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
              {f.id === "all" ? `All in ${areaName}` : f.label}
              {status === "ok" && <span className="ml-1 opacity-70">({fits(f.id).length})</span>}
            </button>
          ))}
        </div>
        <p className="-mt-2 text-xs text-ink-soft">
          {list?.updatedAt && `Last updated ${formatDay(list.updatedAt)}. `}
          Stars come from map data where recorded, otherwise what that hotel chain usually is. Check the official rating on the booking site.
        </p>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.1fr]">
          <ul className="long-list flex max-h-[60vh] flex-col gap-2 overflow-y-auto">
            {status === "loading" && [0, 1, 2].map((i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />)}
            {status === "unreachable" && (
              <li className="rounded-xl border border-sandstone-200 bg-white p-4 text-sm text-ink-soft">
                Couldn&rsquo;t load the hotel list right now. Use the booking links above, or{" "}
                <button type="button" onClick={() => chooseStay({ label: area.name, coordinates: area.center })} className="font-semibold text-saffron-600 underline">
                  stay in {area.name}
                </button>
                .
              </li>
            )}
            {status === "ok" && shownHotels.length === 0 && (
              <li className="text-sm text-ink-soft">No hotels listed here. Try another class or area.</li>
            )}
            {status === "ok" &&
              shownHotels.map(({ h, cls, km }) => (
                <li key={h.id} className="flex items-center justify-between gap-3 rounded-xl border border-sandstone-200 bg-white p-3">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-sandstone-100 text-navy-700"><Icon name="bed" className="h-6 w-6" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-base text-navy-900">{h.name}</span>
                    <span className="text-sm font-semibold text-saffron-600">
                      {classLabel(cls.stars)}
                      {cls.basis === "brand" && <span className="font-normal text-ink-soft"> (usual for the brand)</span>}
                    </span>
                    <span className="block text-sm text-ink-soft">{km.toFixed(1)} km from {areaName}</span>
                    <a href={hotelOnGoogle(h.name)} target="_blank" rel="noopener noreferrer" className="block text-sm font-semibold text-saffron-600 underline-offset-2 hover:underline">
                      Today&rsquo;s price and reviews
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
            <MapView places={pickedPlaces} center={area.center} essentials={shownHotels.map(({ h, km }) => ({ ...h, category: "hotel" as const, distanceKm: km }))} radiusKm={AREA_KM} />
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
