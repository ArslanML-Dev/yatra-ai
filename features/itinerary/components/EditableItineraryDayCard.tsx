"use client";

import { useState } from "react";
import { AnimatePresence } from "framer-motion";
import type { ItineraryDay } from "@/types/itinerary";
import type { Place } from "@/types/place";
import { useTrip } from "@/features/itinerary/trip/use-trip";
import { EditableItinerarySlot, ROUTE_COLOR } from "./EditableItinerarySlot";
import { NearbySuggestions } from "@/features/places/components/NearbySuggestions";
import { EmptyState } from "@/components/ui/EmptyState";
import type { DayAirQuality, DayWeather } from "@/lib/weather/open-meteo";
import { useDayLegs } from "@/features/transport/lib/use-day-legs";
import { DayConditions } from "./DayConditions";
import { MEAL_PHASES, PHASE_REPRESENTATIVE_HOUR, RHYTHM_BY_PACE } from "@/features/itinerary/engine/day-rhythm";
import type { ItinerarySlot } from "@/types/itinerary";

const TIME_OF_DAY_HOUR: Record<ItinerarySlot["timeOfDay"], number> = { morning: 10.5, afternoon: 15.5, evening: 18.5, night: 20 };
const MEAL_GAP: Record<string, string> = { breakfast: "Breakfast near your stay", lunch: "Lunch near here", dinner: "Dinner near here" };

/** Breaks a real day needs that aren't stops: meals the plan has no food
 * stop for, and a rest after lunch. Each has a clock hour to sit at. */
function dayBreaks(day: ItineraryDay, byId: Map<string, Place>, pace: keyof typeof RHYTHM_BY_PACE, smallKids: boolean) {
  if (day.slots.length === 0 || day.clusterId === "outing") return [];
  const eaten = new Set(
    day.slots.filter((s) => byId.get(s.placeId)?.category === "food").map((s) => s.phase ?? byId.get(s.placeId)?.mealSlot),
  );
  const out: { hour: number; label: string; sub: string }[] = RHYTHM_BY_PACE[pace]
    .filter((p) => MEAL_PHASES.includes(p) && !eaten.has(p))
    .map((p) => ({ hour: PHASE_REPRESENTATIVE_HOUR[p], label: MEAL_GAP[p], sub: "no food stop planned, any good local place works" }));
  if (pace !== "packed" || smallKids) {
    out.push({ hour: 14.25, label: smallKids ? "Nap & rest · 1h" : "Rest · 45 min", sub: "back at your stay or a shady café" });
  }
  return out;
}

// Packed-day warnings live in the Trip check panel (lib/trip/auto-checks.ts),
// which counts travel time and offers a lighter version to accept.

interface EditableItineraryDayCardProps {
  day: ItineraryDay;
  placesById: Map<string, Place>;
  allPlaces: Place[];
  totalDays: number;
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
  date,
  weather,
  air,
}: EditableItineraryDayCardProps) {
  const { regenerateDay } = useTrip();
  const [nextOpen, setNextOpen] = useState(false);

  // Legs line up with slots only when every slot's place is known.
  const stopPlaces = day.slots.map((s) => placesById.get(s.placeId));
  const allKnown = stopPlaces.every(Boolean);
  const legs = useDayLegs(allKnown ? stopPlaces.map((p) => p!.coordinates) : []);

  const { trip } = useTrip();
  const prefs = trip?.itinerary.preferences;
  const breaks = dayBreaks(day, placesById, prefs?.pace ?? "moderate", (prefs?.kidsAges ?? []).some((a) => a < 6));
  const slotHour = (s: ItinerarySlot) => (s.phase ? PHASE_REPRESENTATIVE_HOUR[s.phase] : TIME_OF_DAY_HOUR[s.timeOfDay]);
  /** Breaks that go right after slot i (or before the first, at i = -1). */
  const breaksAfter = (i: number) =>
    breaks.filter((b) => {
      const prev = i >= 0 ? slotHour(day.slots[i]) : -Infinity;
      const next = i + 1 < day.slots.length ? slotHour(day.slots[i + 1]) : Infinity;
      return b.hour >= prev && b.hour < next;
    });

  const colorAt = (i: number) => {
    const p = i >= 0 ? placesById.get(day.slots[i]?.placeId) : undefined;
    return p ? ROUTE_COLOR[p.category] : undefined;
  };
  /** Breaks after the last stop end the route, so they draw no line below. */
  const lastBreakIdx = (i: number) => (i === day.slots.length - 1 ? breaksAfter(i).length - 1 : -1);

  const lastSlot = day.slots[day.slots.length - 1];
  const lastPlace = lastSlot ? placesById.get(lastSlot.placeId) : undefined;

  function handleRegenerate() {
    regenerateDay(day.dayNumber, allPlaces);
  }

  return (
    <section className="rounded-card border border-sandstone-200/70 bg-ivory-dim p-3 shadow-soft sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-3">
          <span className="shrink-0 whitespace-nowrap text-h3 font-display text-saffron-600">Day {day.dayNumber}</span>
          {day.theme && <span className="text-body-sm font-medium text-ink-soft">{day.theme}</span>}
          {day.slots.length > 0 && (
            <span className="hidden text-xs text-ink-soft/80 sm:inline">
              {day.slots.length} {day.slots.length === 1 ? "stop" : "stops"} · times approx.
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => handleRegenerate()}
          className="rounded-lg border border-navy-900/20 px-4 py-1.5 text-xs font-medium text-navy-900 transition-colors hover:bg-sandstone-100"
        >
          Regenerate this day
        </button>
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
          <svg viewBox="0 0 24 30" className="h-8 w-6 drop-shadow"><rect x="2" y="1" width="20" height="28" rx="6" fill="#0b4fa8" stroke="#fff" strokeWidth="2" /><rect x="6" y="18" width="12" height="6" rx="2" fill="#cfe0f5" /><path d="M6 7h12M6 12h12" stroke="#ffc800" strokeWidth="2.5" /></svg>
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
                lineBelow={i < day.slots.length - 1 || breaksAfter(i).length > 0}
                previousColor={colorAt(i - 1)}
                totalDays={totalDays}
                date={date}
                hop={i > 0 && allKnown ? { walk: legs.walk[i - 1], drive: legs.drive[i - 1] } : undefined}
              />,
              ...breaksAfter(i).map((b, j) => (
                <BreakRow key={`b-${b.label}`} {...b} lineBelow={j !== lastBreakIdx(i)} />
              )),
            ])}
          </AnimatePresence>
        </ul>
        </div>
      )}

      {lastPlace && (
        <details className="mt-4 rounded-xl bg-white p-4" onToggle={(e) => setNextOpen(e.currentTarget.open)}>
          <summary className="cursor-pointer text-sm font-medium text-navy-900">
            What should you do next?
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
      <p className="pb-5 text-xs leading-5 text-ink-soft">
        <span className="font-medium text-navy-900">{label}</span>
        <span className="hidden sm:inline"> · {sub}</span>
      </p>
    </li>
  );
}
