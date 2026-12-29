"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { useMemo, useState } from "react";
import type { Coordinates } from "@/types/place";
import { formatDay, formatRupees } from "@/lib/utils/format";
import { Skeleton } from "@/components/ui/Skeleton";
import { avgKmTo, type HotelOption } from "../lib/auto-pick";
import { hotelOnGoogle } from "../lib/areas";
import { CLASS_FILTERS, classLabel, hotelClass, type HotelClass } from "../lib/hotel-class";
import type { HotelList } from "../lib/hotel-list";

type Filter = (typeof CLASS_FILTERS)[number]["id"];
const STEP = 6;

/** Every Lucknow hotel by class, nearest to the trip's stops first. */
export function HotelPicker({ list, stops, chosen, priceOf, totalWith, onChoose }: {
  list: HotelList | null;
  stops: Coordinates[];
  chosen?: string;
  /** Our estimate for one night, or null when we have nothing to go by. */
  priceOf: (hotel: HotelOption, stars: HotelClass | null) => number | null;
  /** The whole trip's total with this hotel, shown before it is chosen. */
  totalWith?: (hotel: HotelOption, stars: HotelClass | null) => number;
  onChoose: (hotel: HotelOption) => void;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [shown, setShown] = useState(STEP);
  const hotels = useMemo(
    () =>
      (list?.hotels ?? [])
        .map((hotel) => ({ hotel, ...hotelClass(hotel.name, hotel.stars, hotel.kind), km: stops.length ? avgKmTo(hotel.coordinates, stops) : null }))
        // Rated hotels first: we can say something about their price.
        .sort((a, b) => Number(a.stars === null) - Number(b.stars === null) || (a.km ?? 0) - (b.km ?? 0)),
    [list, stops],
  );
  if (!list) return <Skeleton className="mt-4 h-48 w-full rounded-xl" />;
  if (!hotels.length) return <p className="mt-4 text-ink-soft">The hotel list didn&rsquo;t load. Check your internet and open it again.</p>;

  const fits = (f: Filter, stars: HotelClass | null) => f === "all" || (f === "unrated" ? stars === null : stars === f);
  const words = search.trim().toLowerCase();
  const found = hotels.filter((h) => fits(filter, h.stars) && h.hotel.name.toLowerCase().includes(words));

  return (
    <div className="mt-4">
      <div role="group" aria-label="Hotel class" className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {CLASS_FILTERS.map((f) => (
          <button
            key={String(f.id)}
            type="button"
            aria-pressed={filter === f.id}
            onClick={() => {
              setFilter(f.id);
              setShown(STEP);
            }}
            className={`min-h-11 rounded-lg px-4 font-semibold ${filter === f.id ? "bg-navy-900 text-ivory" : "bg-white text-navy-900 hover:bg-sandstone-200"}`}
          >
            {f.label} ({hotels.filter((h) => fits(f.id, h.stars)).length})
          </button>
        ))}
      </div>
      <label className="mt-3 block">
        <span className="sr-only">Search hotels by name</span>
        <input
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setShown(STEP);
          }}
          placeholder="Search by hotel name"
          className="min-h-11 w-full rounded-lg border border-sandstone-300 bg-white px-3 text-ink"
        />
      </label>
      <ul className="mt-3 divide-y divide-sandstone-200 rounded-lg bg-white px-4">
        {found.slice(0, shown).map(({ hotel, stars, basis, km }) => {
          const price = priceOf(hotel, stars);
          const mine = hotel.name === chosen;
          return (
            <li key={hotel.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
              <div className="min-w-0 basis-60 grow">
                <p className="font-semibold text-navy-900" translate="no">{hotel.name}</p>
                <p className="text-ink-soft">
                  {classLabel(stars)}
                  {basis === "brand" && stars !== 2 && " (usual for this brand)"}
                  {km !== null && `, ${km.toFixed(1)} km from your stops`}
                </p>
                {price !== null && <p className="text-ink">About {formatRupees(price)} a night, our estimate</p>}
                {totalWith && !mine && <p className="text-ink">Trip total becomes <span className="font-semibold text-navy-900">{formatRupees(totalWith(hotel, stars))}</span></p>}
                <a href={hotelOnGoogle(hotel.name)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold text-saffron-600 underline underline-offset-4">
                  Today&rsquo;s price and reviews
                </a>
              </div>
              <button
                type="button"
                disabled={mine}
                onClick={() => onChoose(hotel)}
                aria-label={mine ? `${hotel.name} is your hotel` : `Choose ${hotel.name}`}
                className={`min-h-11 rounded-lg px-5 font-semibold ${mine ? "bg-leaf-600/10 text-leaf-600" : "bg-saffron-500 text-board-ink"}`}
              >
                {mine ? "Your hotel" : "Choose"}
              </button>
            </li>
          );
        })}
        {found.length === 0 && <li className="py-4 text-ink-soft">No hotel with that name here. Try another class.</li>}
      </ul>
      {found.length > shown && (
        <button type="button" onClick={() => setShown((n) => n + 12)} className="mt-3 min-h-11 rounded-lg border border-navy-900/20 bg-white px-5 font-semibold text-navy-900">
          Show more hotels ({found.length - shown} left)
        </button>
      )}
      <p className="mt-3 text-sm text-ink-soft">
        {list.updatedAt && `Hotel list last updated ${formatDay(list.updatedAt)}. `}
        Stars come from map data, or from what the brand usually is. Google shows the price for your dates.{totalWith && " Once you choose a hotel, you can enter that price and the budget uses it."}
      </p>
    </div>
  );
}
