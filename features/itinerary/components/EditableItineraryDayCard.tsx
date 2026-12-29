"use client";

import { useState } from "react";
import { AnimatePresence } from "framer-motion";
import type { ItineraryDay } from "@/types/itinerary";
import type { Place } from "@/types/place";
import { useTrip } from "@/features/itinerary/trip/use-trip";
import { EditableItinerarySlot, routeColor, slotHour } from "./EditableItinerarySlot";
import { NearbySuggestions } from "@/features/places/components/NearbySuggestions";
import { DayMapButton } from "./TripDayMap";
import { EmptyState } from "@/components/ui/EmptyState";
import type { DayAirQuality, DayWeather } from "@/lib/weather/open-meteo";
import { useDayLegs } from "@/features/transport/lib/use-day-legs";
import { clockLabel, type WayFind } from "@/features/itinerary/trip/on-your-way";
import { WayRow } from "./WayRow";
import { DayConditions } from "./DayConditions";
import { dayBreaks } from "@/features/itinerary/trip/day-breaks";
import { PlaceImage } from "@/features/places/components/PlaceImage";
import type { ItinerarySlot } from "@/types/itinerary";

const TIME_OF_DAY_HOUR: Record<ItinerarySlot["timeOfDay"], number> = { morning: 10.5, afternoon: 15.5, evening: 18.5, night: 20 };
// Packed-day warnings live in the Trip check panel (lib/trip/auto-checks.ts),
// which counts travel time and offers a lighter version to accept.

interface EditableItineraryDayCardProps {
  day: ItineraryDay;
  placesById: Map<string, Place>;
  allPlaces: Place[];
  totalDays: number;
  /** Markets and snacks this day passes. */
  way?: WayFind[];
  /** This day's date (YYYY-MM-DD), once the trip has a start date. */
  date?: string;
  weather?: DayWeather;
  air?: DayAirQuality;
}

export function EditableItineraryDayCard({
  day,
  placesById,
  allPlaces,
  totalDays,
  way = [],
  date,
  weather,
  air,
}: EditableItineraryDayCardProps) {
  const { regenerateDay, addStop } = useTrip();
  const [nextOpen, setNextOpen] = useState(false);

  // Legs line up with slots only when every slot's place is known.
  const stopPlaces = day.slots.map((s) => placesById.get(s.placeId));
  const allKnown = stopPlaces.every(Boolean);
  const legs = useDayLegs(allKnown ? stopPlaces.map((p) => p!.coordinates) : []);

  const { trip } = useTrip();
  const prefs = trip?.itinerary.preferences;
  const breaks = dayBreaks(day, placesById, prefs);
  const hourOf = (s: ItinerarySlot) => slotHour(s) ?? TIME_OF_DAY_HOUR[s.timeOfDay];
  /** Breaks that go right after slot i (or before the first, at i = -1). */
  const breaksAfter = (i: number) =>
    breaks.filter((b) => {
      const prev = i >= 0 ? hourOf(day.slots[i]) : -Infinity;
      const next = i + 1 < day.slots.length ? hourOf(day.slots[i + 1]) : Infinity;
      return b.hour >= prev && b.hour < next;
    });

  const wayAfter = (i: number) => way.filter((w) => w.afterSlot === i);

  const colorAt = (i: number) => {
    const p = i >= 0 ? placesById.get(day.slots[i]?.placeId) : undefined;
    return p ? routeColor(p) : undefined;
  };
  /** Breaks after the last stop end the route, so they draw no line below. */
  const lastBreakIdx = (i: number) => (i === day.slots.length - 1 ? breaksAfter(i).length - 1 : -1);

  const lastSlot = day.slots[day.slots.length - 1];
  const lastPlace = lastSlot ? placesById.get(lastSlot.placeId) : undefined;

  /** The photo over the day: its first sight, or its first meal on a day of only food. */
  const lead = stopPlaces.find((p) => p && p.category !== "food" && p.images.length > 0) ?? stopPlaces.find((p) => p && p.images.length > 0);

  function handleRegenerate() {
    regenerateDay(day.dayNumber, allPlaces);
  }

  return (
    <section id={`day-${day.dayNumber}`} aria-labelledby={`day-${day.dayNumber}-title`} className="trip-day">
      <div className="trip-day-head">
        {lead && (
          <div className="trip-day-arch">
            <PlaceImage place={lead} sizes="(min-width: 640px) 9rem, 6rem" iconSize="sm" className="object-cover" />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-lg font-semibold text-saffron-600">Day {day.dayNumber}</p>
          <h2 id={`day-${day.dayNumber}-title`} className="text-[clamp(1.6rem,5vw,2.3rem)] leading-[1.1] text-navy-900">{day.theme ?? "Your day"}</h2>
          {day.about && <p className="mt-2 text-base leading-relaxed text-ink-soft">{day.about}</p>}
          <button type="button" onClick={handleRegenerate} className="mt-2 min-h-11 text-left text-base font-semibold text-navy-900 underline decoration-sandstone-300 underline-offset-4 hover:decoration-current">
            Swap this day for another
          </button>
          <DayMapButton day={day} placesById={placesById} />
        </div>
      </div>
      <DayConditions weather={weather} air={air} />

      {day.slots.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            title="A lighter day"
            description="No fresh recommendations left for this day yet. Use it to revisit a favourite spot at your own pace."
          />
        </div>
      ) : (
        <div className="relative mt-6">
        <span data-train aria-hidden="true" className="invisible absolute left-0 top-0 z-10 flex w-7 justify-center sm:left-[4.75rem] sm:w-8">
          <svg viewBox="0 0 24 30" className="h-8 w-6 drop-shadow"><rect x="2" y="1" width="20" height="28" rx="6" fill="var(--route-see)" stroke="var(--color-ivory)" strokeWidth="2" /><rect x="6" y="18" width="12" height="6" rx="2" fill="var(--color-ivory)" /><path d="M6 7h12M6 12h12" stroke="var(--color-ivory)" strokeWidth="2.5" /></svg>
        </span>
        <ul className="flex flex-col">
          <AnimatePresence initial={false}>
            {breaksAfter(-1).map((b) => (
              <BreakRow key={`b-${b.label}`} {...b} lineBelow />
            ))}
            {day.slots.flatMap((slot, i) => [
              <EditableItinerarySlot
                key={slot.id}
                slot={slot}
                place={placesById.get(slot.placeId)}
                previousPlace={i > 0 ? placesById.get(day.slots[i - 1].placeId) : undefined}
                dayNumber={day.dayNumber}
                isFirst={i === 0}
                isLast={i === day.slots.length - 1}
                stopNumber={i + 1}
                lineBelow={i < day.slots.length - 1 || breaksAfter(i).length > 0 || wayAfter(i).length > 0}
                previousColor={colorAt(i - 1)}
                totalDays={totalDays}
                date={date}
                hop={i > 0 && allKnown ? { walk: legs.walk[i - 1], drive: legs.drive[i - 1] } : undefined}
              />,
              ...wayAfter(i).map((w, j, all) => (
                <WayRow
                  key={`w-${w.place.id}`}
                  find={w}
                  lineBelow={i < day.slots.length - 1 || breaksAfter(i).length > 0 || j < all.length - 1}
                  onAdd={() => addStop(day.dayNumber, w.place, i + 1, w.startHour === null ? undefined : clockLabel(w.startHour))}
                />
              )),
              ...breaksAfter(i).map((b, j) => (
                <BreakRow key={`b-${b.label}`} {...b} lineBelow={j !== lastBreakIdx(i)} />
              )),
            ])}
          </AnimatePresence>
        </ul>
        </div>
      )}

      {lastPlace && (
        <details className="border-t border-sandstone-200 pt-4" onToggle={(e) => setNextOpen(e.currentTarget.open)}>
          <summary className="cursor-pointer py-2 text-base font-semibold text-navy-900">
            More places near your last stop
          </summary>
          {/* Mounted only once opened: each mount may ask Gemini to rank. */}
          {nextOpen && (
          <div className="mt-3">
            <NearbySuggestions
              origin={lastPlace}
              curatedNearby={lastPlace.nearbyIds
                .map((id) => placesById.get(id))
                .filter((p): p is Place => Boolean(p))}
              allPlaces={allPlaces}
              framing="whats-next"
            />
          </div>
          )}
        </details>
      )}
    </section>
  );
}

/** A meal or rest break on the route: a small hollow dot, quiet text. */
function BreakRow({ label, sub, lineBelow }: { label: string; sub: string; lineBelow: boolean }) {
  return (
    <li className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3 sm:grid-cols-[4rem_2rem_minmax(0,1fr)] sm:gap-x-3">
      <span aria-hidden="true" className="hidden sm:block" />
      <span aria-hidden="true" className="flex flex-col items-center">
        <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full border border-sandstone-300 bg-ivory-dim" />
        {lineBelow && <span className="mt-1 w-[3px] flex-1 rounded-full bg-sandstone-200" />}
      </span>
      <p className="pb-5 text-sm leading-5 text-ink-soft">
        <span className="font-medium text-navy-900">{label}</span>
        <span> · {sub}</span>
      </p>
    </li>
  );
}
