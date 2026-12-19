"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import type { ItinerarySlot } from "@/types/itinerary";
import type { Place } from "@/types/place";
import type { UserPreferences } from "@/types/user-preferences";
import { useTrip } from "@/features/itinerary/trip/use-trip";
import { useDirectionsLink } from "@/lib/geo/use-directions-link";
import { PlaceImage } from "@/features/places/components/PlaceImage";
import type { Leg } from "@/features/transport/lib/osrm";
import { HopInfo } from "./HopInfo";
import { travellerFrom } from "@/features/transport/lib/choose-ride";
import { isSnack, PHASE_REPRESENTATIVE_HOUR } from "@/features/itinerary/engine/day-rhythm";
import { StopDetails } from "./StopDetails";

const TIME_LABELS: Record<ItinerarySlot["timeOfDay"], string> = {
  morning: "Morning",
  afternoon: "Afternoon",
  evening: "Evening",
  night: "Night",
};

const PHASE_CHIP: Partial<Record<NonNullable<ItinerarySlot["phase"]>, string>> = {
  breakfast: "🍳 Breakfast",
  lunch: "🍛 Lunch",
  dinner: "🍽️ Dinner",
};

const CATEGORY_ICON: Record<Place["category"], string> = {
  heritage: "🏛️",
  food: "🍢",
  shopping: "🛍️",
  parks: "🌳",
  riverfront_evening: "🌅",
  culture: "🎭",
  transport: "🚉",
};

const DEFAULT_PREFS = {
  destinationId: "lucknow",
  days: 1,
  group: "solo",
  interests: [],
  pace: "moderate",
  budget: null,
  confidence: "high",
  unresolvedFields: [],
} satisfies UserPreferences;

/** Approximate start hour of a slot (24h), for night-time ride choices. */
function slotHour(slot: ItinerarySlot): number | undefined {
  const m = slot.note?.match(/^(\d{1,2}):(\d{2}) ([AP])M/);
  if (m) return (Number(m[1]) % 12) + (m[3] === "P" ? 12 : 0) + Number(m[2]) / 60;
  return slot.phase ? PHASE_REPRESENTATIVE_HOUR[slot.phase] : undefined;
}

/** "8:00 AM"-style start for a slot: the outing's own clock time, else the
 * day-rhythm hour for its phase (approximate), else the time-of-day word. */
function slotClock(slot: ItinerarySlot): string {
  const fromNote = slot.note?.match(/^\d{1,2}:\d{2} [AP]M/)?.[0];
  if (fromNote) return fromNote;
  if (!slot.phase) return TIME_LABELS[slot.timeOfDay];
  const h = PHASE_REPRESENTATIVE_HOUR[slot.phase];
  const hh = ((Math.floor(h) + 11) % 12) + 1;
  return `~${hh}:${h % 1 ? "30" : "00"} ${h < 12 ? "AM" : "PM"}`;
}

const duration = (min: number) => (min >= 60 ? `${Math.floor(min / 60)}h${min % 60 ? ` ${min % 60}m` : ""}` : `${min} min`);

interface EditableItinerarySlotProps {
  slot: ItinerarySlot;
  place?: Place;
  previousPlace?: Place;
  dayNumber: number;
  isFirst: boolean;
  isLast: boolean;
  totalDays: number;
  /** Travel from the previous stop (road route or straight-line estimate). */
  hop?: { walk?: Leg; drive?: Leg };
  /** This day's date (YYYY-MM-DD), for closing-day warnings. */
  date?: string;
}

export function EditableItinerarySlot({
  slot,
  place,
  previousPlace,
  dayNumber,
  isFirst,
  isLast,
  totalDays,
  hop,
  date,
}: EditableItinerarySlotProps) {
  const { trip, referencePoint, toggleLock, removeStop, reorderStop, moveStopToDay } = useTrip();

  const prefersReducedMotion = useReducedMotion();
  // Honest default origin: the previous stop that day, or the user's
  // chosen reference point for the first stop, or nothing.
  const directions = useDirectionsLink(
    place?.coordinates,
    previousPlace?.coordinates ?? referencePoint?.coordinates,
    place?.name,
  );

  if (!place) return null;
  const menuItem = "w-full rounded-lg px-3 py-2 text-left text-sm text-navy-900 hover:bg-sandstone-100 disabled:opacity-40";
  const chip = "inline-flex items-center gap-1 rounded-full bg-sandstone-100 px-2.5 py-0.5 text-xs text-ink-soft";
  const price = place.priceRange && place.priceRange !== "unknown" ? (place.priceRange === "free" ? "Free" : place.priceRange) : null;

  return (
    <motion.li
      layout={!prefersReducedMotion}
      initial={prefersReducedMotion ? undefined : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={prefersReducedMotion ? undefined : { opacity: 0, x: -12 }}
      transition={{ duration: 0.25 }}
      className="relative flex gap-2 sm:gap-4"
    >
      {/* Timeline rail: a dot per stop and a line down to the next one. */}
      <div aria-hidden="true" className="flex w-4 shrink-0 flex-col items-center">
        <span
          className={`mt-1.5 h-3 w-3 shrink-0 rounded-full border-2 ${
            slot.locked ? "border-saffron-600 bg-saffron-600" : "border-navy-900/30 bg-ivory"
          }`}
        />
        {!isLast && <span className="mt-1 w-px flex-1 bg-sandstone-200" />}
      </div>

      <div className="min-w-0 flex-1">
        {previousPlace && hop && (
          <HopInfo
            from={previousPlace}
            to={place}
            walk={hop.walk}
            drive={hop.drive}
            traveller={travellerFrom(trip?.itinerary.preferences ?? DEFAULT_PREFS)}
            hour={slotHour(slot)}
          />
        )}
        <div className="mt-1 flex gap-3 rounded-card border border-sandstone-200/70 bg-white p-3 shadow-soft">
          <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-sandstone-100 sm:h-20 sm:w-20">
            <PlaceImage place={place} sizes="80px" iconSize="sm" className="object-cover" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-full bg-saffron-600/10 px-2.5 py-0.5 text-xs font-semibold text-saffron-600">
                {slotClock(slot)}
              </span>
              {slot.phase && PHASE_CHIP[slot.phase] && !isSnack(place) && <span className={chip}>{PHASE_CHIP[slot.phase]}</span>}
              {isSnack(place) && <span className={chip}>🍨 Snack</span>}
              {slot.locked && <span className={chip}>🔒 Must-visit</span>}
            </div>
            <Link href={`/place/${place.id}`} className="mt-1 block font-display text-base leading-snug text-navy-900 hover:underline">
              <span aria-hidden="true">{CATEGORY_ICON[place.category]} </span>
              {place.name}
            </Link>
            {slot.reason && <p className="mt-0.5 line-clamp-1 text-xs text-ink-soft">{slot.reason}</p>}
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <span className={chip}>⏱ {duration(place.category === "food" ? Math.min(place.estimatedVisitMinutes, 60) : place.estimatedVisitMinutes)}</span>
              {price && <span className={chip}>{price}</span>}
              {place.area && <span className={chip}>📍 {place.area.replace(/-/g, " ")}</span>}
            </div>
            <StopDetails place={place} date={date} previousPlace={previousPlace} />
          </div>

          {/* Every control lives in one menu, so the card stays calm. */}
          <details className="relative shrink-0 self-start">
            <summary
              aria-label={`Options for ${place.name}`}
              className="flex h-8 w-8 cursor-pointer list-none items-center justify-center rounded-full text-lg leading-none text-ink-soft hover:bg-sandstone-100 [&::-webkit-details-marker]:hidden"
            >
              ⋯
            </summary>
            <div className="absolute right-0 z-20 mt-1 flex w-52 flex-col rounded-xl border border-sandstone-200 bg-white p-1.5 shadow-lift">
              <a href={directions?.url} className={menuItem}>🧭 Directions</a>
              <Link href={`/map?highlight=${place.id}`} className={menuItem}>🗺️ View on map</Link>
              <button type="button" disabled={isFirst} onClick={() => reorderStop(dayNumber, slot.id, "up")} className={menuItem}>
                ↑ Earlier in the day
              </button>
              <button type="button" disabled={isLast} onClick={() => reorderStop(dayNumber, slot.id, "down")} className={menuItem}>
                ↓ Later in the day
              </button>
              {totalDays > 1 && (
                <label className="flex items-center justify-between gap-2 px-3 py-2 text-sm text-navy-900">
                  Move to
                  <select
                    aria-label={`Move ${place.name} to another day`}
                    value={dayNumber}
                    onChange={(e) => moveStopToDay(slot.id, Number(e.target.value))}
                    className="rounded-lg border border-sandstone-200 bg-white px-1 py-1 text-xs text-ink-soft"
                  >
                    {Array.from({ length: totalDays }, (_, i) => i + 1).map((d) => (
                      <option key={d} value={d}>
                        Day {d}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <button type="button" aria-pressed={Boolean(slot.locked)} onClick={() => toggleLock(slot.id)} className={menuItem}>
                {slot.locked ? "🔓 Unlock" : "🔒 Lock as must-visit"}
              </button>
              {!slot.locked && (
                <button type="button" onClick={() => removeStop(slot.id)} className={`${menuItem} text-red-700`}>
                  ✕ Remove
                </button>
              )}
            </div>
          </details>
        </div>
      </div>
    </motion.li>
  );
}
