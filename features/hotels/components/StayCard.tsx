"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { useState } from "react";
import Link from "next/link";
import type { NamedLocation } from "@/types/trip";
import type { Coordinates } from "@/types/place";
import { hotelRate } from "@/features/itinerary/trip/budget-plan";
import { bookingLinks } from "../lib/areas";
import { avgKmTo, type HotelOption, type HotelPick } from "../lib/auto-pick";
import { hotelClass } from "../lib/hotel-class";
import { useHotels } from "../lib/use-hotel-picks";
import { HotelPicker } from "./HotelPicker";

const classText = (stars: HotelPick["stars"]) => (stars === null ? "class not listed" : stars === 2 ? "budget stay" : `${stars}-star`);

/**
 * The hotel on the trip. Yatranama picks one that fits; the traveller can swap
 * it in one tap, open every hotel right here, or say they don't need one.
 */
export function StayCard({
  stay,
  picks,
  noHotel,
  onChoose,
  onNone,
  stops,
  startOpen = false,
}: {
  stay: NamedLocation | null | undefined;
  picks: HotelPick[] | null;
  noHotel: boolean;
  onChoose: (hotel: HotelOption) => void;
  onNone: () => void;
  /** The trip's stops: with them, every hotel can be browsed inside the card. Without them, the page has its own list (#all-hotels). */
  stops?: Coordinates[];
  startOpen?: boolean;
}) {
  const [open, setOpen] = useState(startOpen);
  const [all, setAll] = useState(false);
  const list = useHotels(all);
  const pick = picks?.find((p) => p.hotel.name === stay?.label);
  // A hotel from the full list isn't among our picks, so work out the same two facts for it.
  const current = pick ?? (stay && stops?.length ? { stars: hotelClass(stay.label).stars, avgKm: avgKmTo(stay.coordinates, stops) } : null);
  const others = (picks ?? []).filter((p) => p !== pick).slice(0, 3);

  function choose(hotel: HotelOption) {
    onChoose(hotel);
    setOpen(false);
    setAll(false);
  }

  return (
    <section aria-labelledby="stay-title" className="rounded-2xl border border-sandstone-200 bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 basis-full sm:flex-1 sm:basis-0">
          <h2 id="stay-title" className="text-sm font-semibold text-ink-soft">{stay ? "You're staying at" : "Your stay"}</h2>
          <p className="font-display text-xl text-navy-900" translate="no">
            {stay ? stay.label : noHotel ? "No hotel on this trip" : picks === null ? "Finding a hotel near your stops…" : "No hotel picked yet"}
          </p>
          {stay && current && (
            <p className="mt-1 text-sm text-ink-soft">
              {stay.source === "auto" ? "Picked for you: " : ""}
              {classText(current.stars)}, about {current.avgKm.toFixed(1)} km from your stops on average.
            </p>
          )}
        </div>
        <div className="flex gap-2">
          {stay && (
            <a href={bookingLinks(stay.label)[0].href} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center rounded-xl bg-navy-900 px-4 text-sm font-semibold text-ivory hover:bg-navy-800">
              See prices ↗
            </a>
          )}
          <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="min-h-11 rounded-xl border border-sandstone-300 px-4 text-sm font-semibold text-navy-900 hover:bg-sandstone-100">
            {open ? "Close" : stay ? "Change" : "Choose"}
          </button>
        </div>
      </div>
      {open && (
        <div className="mt-4 border-t border-sandstone-200 pt-4">
          {all && stops ? (
            <HotelPicker list={list} stops={stops} chosen={stay?.label} priceOf={hotelRate} onChoose={choose} />
          ) : (
          <ul className="flex flex-col divide-y divide-sandstone-100">
            {others.map((p) => (
              <li key={p.hotel.id} className="flex items-center justify-between gap-3 py-2">
                <span className="min-w-0">
                  <span className="block font-semibold text-navy-900" translate="no">{p.hotel.name}</span>
                  <span className="block text-sm text-ink-soft">{classText(p.stars)}, about {p.avgKm.toFixed(1)} km from your stops</span>
                </span>
                <button
                  type="button"
                  onClick={() => choose(p.hotel)}
                  className="min-h-11 shrink-0 rounded-xl bg-sandstone-100 px-4 text-sm font-semibold text-navy-900 hover:bg-sandstone-200"
                >
                  Stay here
                </button>
              </li>
            ))}
          </ul>
          )}
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-saffron-600">
            {stops ? (
              <>
                {!all && <button type="button" onClick={() => setAll(true)} className="min-h-11 underline-offset-2 hover:underline">More hotels, by star class</button>}
                <Link href="/hotels" className="flex min-h-11 items-center underline-offset-2 hover:underline">See them on the map</Link>
              </>
            ) : (
              <a href="#all-hotels" className="flex min-h-11 items-center underline-offset-2 hover:underline">All hotels on the map</a>
            )}
            {!noHotel && (
              <button
                type="button"
                onClick={() => {
                  onNone();
                  setOpen(false);
                }}
                className="min-h-11 underline-offset-2 hover:underline"
              >
                I don&rsquo;t need a hotel
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
