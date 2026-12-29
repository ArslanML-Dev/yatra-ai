"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { Itinerary, ItineraryDay } from "@/types/itinerary";
import type { Place } from "@/types/place";
import { Icon } from "@/components/ui/Icon";

const MapView = dynamic(() => import("@/features/map/components/MapView").then((m) => m.MapView), {
  ssr: false,
  loading: () => <p className="flex h-full items-center justify-center text-base text-ink-soft">Opening the map…</p>,
});

/** Where the map opens, before the day's pins set the view. */
const LUCKNOW_CENTER = { lat: 26.8505, lng: 80.9465 };

/** The day's stops with the numbers they carry in the plan. Trips out of the city would shrink the map to dots. */
function dayStops(day: ItineraryDay, placesById: Map<string, Place>) {
  return day.slots.flatMap((slot, i) => {
    const place = placesById.get(slot.placeId);
    return place && !place.dayTripKm ? [{ slotId: slot.id, number: i + 1, place }] : [];
  });
}

/** One day on the map: numbered pins, joined by a thread in the order you visit them. */
function DayMap({ day, placesById, activeId, onPick }: { day: ItineraryDay; placesById: Map<string, Place>; activeId?: string; onPick?: (slotId: string) => void }) {
  const stops = useMemo(() => dayStops(day, placesById), [day, placesById]);
  const places = useMemo(() => stops.map((s) => s.place), [stops]);
  const numbers = useMemo(() => new Map(stops.map((s) => [s.place.id, s.number])), [stops]);
  return (
    <MapView
      places={places}
      center={LUCKNOW_CENTER}
      placeNumbers={numbers}
      activePlaceId={stops.find((s) => s.slotId === activeId)?.place.id}
      onPlaceTap={(id) => {
        const slot = stops.find((s) => s.place.id === id);
        if (slot) onPick?.(slot.slotId);
      }}
    />
  );
}

const WIDE = "(min-width: 1024px)";
const subscribeWide = (cb: () => void) => {
  const query = matchMedia(WIDE);
  query.addEventListener("change", cb);
  return () => query.removeEventListener("change", cb);
};

/** Laptops: the map stays beside the plan and shows the day being read. Phones use DayMapButton instead. */
export function TripSideMap({ itinerary, placesById }: { itinerary: Itinerary; placesById: Map<string, Place> }) {
  const wide = useSyncExternalStore(subscribeWide, () => matchMedia(WIDE).matches, () => false);
  const [dayNumber, setDayNumber] = useState(1);
  const [activeId, setActiveId] = useState<string>();
  const dayCount = itinerary.days.length;

  useEffect(() => {
    if (!wide) return;
    const seen = new IntersectionObserver(
      (entries) => {
        const entry = entries.find((e) => e.isIntersecting);
        if (entry) setDayNumber(Number(entry.target.id.replace("day-", "")));
      },
      // A thin band a third of the way down: the day crossing it is the one being read.
      { rootMargin: "-35% 0px -64% 0px" },
    );
    for (const el of document.querySelectorAll(".trip-day")) seen.observe(el);
    const point = (e: Event) => setActiveId((e.target as Element).closest<HTMLElement>("[data-stop]")?.dataset.stop);
    const plan = document.getElementById("trip-days");
    plan?.addEventListener("pointerover", point);
    plan?.addEventListener("focusin", point);
    return () => {
      seen.disconnect();
      plan?.removeEventListener("pointerover", point);
      plan?.removeEventListener("focusin", point);
    };
  }, [wide, dayCount]);

  const day = itinerary.days.find((d) => d.dayNumber === dayNumber) ?? itinerary.days[0];
  if (!wide || !day) return null;

  return (
    <aside aria-label="Map of your trip" className="trip-side-map">
      <div className="flex min-h-14 items-center justify-between gap-3 px-4 py-2">
        <p className="min-w-0 truncate font-display text-xl text-navy-900">{day.theme ?? `Day ${day.dayNumber}`}</p>
        {dayCount > 1 && dayCount <= 5 && (
          <div role="group" aria-label="Day on the map" className="flex shrink-0">
            {itinerary.days.map((d) => (
              <button
                key={d.dayNumber}
                type="button"
                aria-label={`Day ${d.dayNumber}`}
                aria-pressed={d.dayNumber === day.dayNumber}
                onClick={() => setDayNumber(d.dayNumber)}
                className={`grid h-11 w-11 place-items-center rounded-lg text-base font-semibold ${d.dayNumber === day.dayNumber ? "bg-navy-900 text-ivory" : "text-navy-900 hover:bg-sandstone-100"}`}
              >
                {d.dayNumber}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="min-h-0 flex-1">
        <DayMap
          day={day}
          placesById={placesById}
          activeId={activeId}
          onPick={(slotId) => {
            setActiveId(slotId);
            document.querySelector(`[data-stop="${CSS.escape(slotId)}"]`)?.scrollIntoView({ block: "center" });
          }}
        />
      </div>
      <p className="px-4 py-2 text-sm text-ink-soft">The dotted line shows the order of your stops, not the road.</p>
    </aside>
  );
}

/** Phones and tablets: the same map of one day, filling the screen when asked for. */
export function DayMapButton({ day, placesById }: { day: ItineraryDay; placesById: Map<string, Place> }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  if (dayStops(day, placesById).length === 0) return null;
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          dialog.current?.showModal();
        }}
        className="inline-flex min-h-11 items-center gap-2 text-base font-semibold text-navy-900 underline decoration-sandstone-300 underline-offset-4 hover:decoration-current lg:hidden"
      >
        <Icon name="map" /> See day {day.dayNumber} on the map
      </button>
      <dialog ref={dialog} onClose={() => setOpen(false)} aria-label={`Map of day ${day.dayNumber}`} className="day-map-sheet">
        <div className="flex items-center justify-between gap-3 py-2 pl-4 pr-2">
          <p className="min-w-0 truncate font-display text-xl text-navy-900">Day {day.dayNumber}{day.theme ? `: ${day.theme}` : ""}</p>
          <button type="button" onClick={() => dialog.current?.close()} className="min-h-11 shrink-0 rounded-lg px-4 font-semibold text-navy-900 hover:bg-sandstone-100">Close</button>
        </div>
        <div className="min-h-0 flex-1">{open && <DayMap day={day} placesById={placesById} />}</div>
        <p className="px-4 py-3 text-sm text-ink-soft">The dotted line shows the order of your stops, not the road.</p>
      </dialog>
    </>
  );
}
