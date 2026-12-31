"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import type { ItinerarySlot } from "@/types/itinerary";
import type { Place } from "@/types/place";
import type { UserPreferences } from "@/types/user-preferences";
import { toast } from "@/components/ui/Toasts";
import { closeOnLeave } from "@/components/ui/close-on-leave";
import { useTrip } from "@/features/itinerary/trip/use-trip";
import { PlaceImage } from "@/features/places/components/PlaceImage";
import type { Leg } from "@/features/transport/lib/osrm";
import { HopInfo } from "./HopInfo";
import { travellerFrom } from "@/features/transport/lib/choose-ride";
import { isSnack, PHASE_REPRESENTATIVE_HOUR } from "@/features/itinerary/engine/day-rhythm";
import { StopDetails } from "./StopDetails";
import { DirectionsButton } from "./DirectionsButton";
import { Icon } from "@/components/ui/Icon";

const TIME_LABELS: Record<ItinerarySlot["timeOfDay"], string> = {
  morning: "Morning",
  afternoon: "Afternoon",
  evening: "Evening",
  night: "Night",
};

const PHASE_LABEL: Partial<Record<NonNullable<ItinerarySlot["phase"]>, string>> = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
};

/** Two colours on the route: red where you eat, green where you look around. */
export const routeColor = (place: Place) => (place.category === "food" ? "var(--route-eat)" : "var(--route-see)");

const titleCase = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase());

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
export function slotHour(slot: ItinerarySlot): number | undefined {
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
  /** 1-based position of this stop in the day, shown in its dot. */
  stopNumber: number;
  /** Draw the route line on below this stop (more stops or breaks follow). */
  lineBelow: boolean;
  /** Colour of the previous stop's dot, so the hop line blends into this one. */
  previousColor?: string;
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
  stopNumber,
  lineBelow,
  previousColor,
  totalDays,
  hop,
  date,
}: EditableItinerarySlotProps) {
  const { trip, toggleLock, removeStop, reorderStop, moveStopToDay, replaceTrip } = useTrip();

  function remove() {
    const before = trip;
    removeStop(slot.id);
    toast(`${place?.name ?? "Stop"} removed`, { undo: before ? () => replaceTrip(before) : undefined });
  }


  const prefersReducedMotion = useReducedMotion();
  if (!place) return null;
  const menuItem = "w-full rounded-lg px-3 py-2.5 text-left text-sm text-navy-900 hover:bg-sandstone-100 disabled:opacity-40";
  const price = place.priceRange && place.priceRange !== "unknown" ? (place.priceRange === "free" ? "Free" : place.priceRange) : null;

  const color = routeColor(place);
  const clock = slotClock(slot);
  const [time, meridiem] = clock.replace("~", "").split(" ");
  const meta = [
    slot.phase && PHASE_LABEL[slot.phase] && !isSnack(place) ? PHASE_LABEL[slot.phase] : null,
    isSnack(place) ? "Snack" : null,
    duration(place.category === "food" ? Math.min(place.estimatedVisitMinutes, 60) : place.estimatedVisitMinutes),
    price,
    place.dayTripKm ? `${place.dayTripKm} km from Lucknow` : place.area ? titleCase(place.area.replace(/-/g, " ")) : null,
  ].filter(Boolean);

  return (
    <motion.li
      data-stop={slot.id}
      layout={!prefersReducedMotion}
      initial={prefersReducedMotion ? undefined : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={prefersReducedMotion ? undefined : { opacity: 0, x: -12 }}
      transition={{ duration: 0.25 }}
      className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3 sm:grid-cols-[4rem_2rem_minmax(0,1fr)] sm:gap-x-3"
    >
      {/* The hop from the previous stop rides on the route line itself. */}
      {previousPlace && hop && (
        <>
          <span aria-hidden="true" className="hidden sm:block" />
          <span aria-hidden="true" className="flex justify-center">
            <span
              className="w-[3px] rounded-full"
              style={{ backgroundImage: `linear-gradient(${previousColor ?? color}, ${color})` }}
            />
          </span>
          <HopInfo
            from={previousPlace}
            to={place}
            walk={hop.walk}
            drive={hop.drive}
            traveller={travellerFrom(trip?.itinerary.preferences ?? DEFAULT_PREFS)}
            hour={slotHour(slot)}
          />
        </>
      )}

      {/* Time column: crisp clock, approximate unless the outing set it. */}
      <p
        className="hidden pt-1 text-right leading-none sm:block"
        title={clock.startsWith("~") ? "Approximate time" : undefined}
      >
        <span className="block text-sm font-semibold tabular-nums text-navy-900">{time}</span>
        {meridiem && <span className="mt-1 block text-[10px] font-medium text-ink-soft">{meridiem}</span>}
      </p>

      {/* Route rail: a numbered dot in the stop's colour, line on to the next. */}
      <span aria-hidden="true" className="flex flex-col items-center">
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-[#ffffff] ${
            slot.locked ? "ring-2 ring-offset-2 ring-offset-ivory-dim" : ""
          }`}
          style={{ backgroundColor: color, ["--tw-ring-color" as string]: color, boxShadow: `0 0 0 4px color-mix(in srgb, ${color} 14%, transparent)` }}
        >
          {slot.visited ? <Icon name="check" className="h-4 w-4" /> : stopNumber}
        </span>
        {lineBelow && (
          <span
            className="mt-1 w-[3px] flex-1 rounded-full"
            style={{ backgroundImage: `linear-gradient(${color}, color-mix(in srgb, ${color} 33%, transparent))` }}
          />
        )}
      </span>

      <div className="min-w-0 pb-6">
      <div className="flex gap-3">
        <div className="min-w-0 flex-1">
          {/* On phones the time sits above the name, freeing the width. */}
          <p className="mb-0.5 text-sm font-semibold tabular-nums text-saffron-600 sm:hidden">
            {clock}
          </p>
          <Link
            href={`/place/${place.id}`}
            className="block font-display text-[17px] leading-snug text-navy-900 hover:underline sm:text-lg"
          >
            {place.name}
          </Link>
          <p className="mt-1 text-xs text-ink-soft">
            {(slot.visited || slot.skipped) && <span className="font-semibold text-navy-900">{slot.visited ? "Seen" : "Skipped"} · </span>}
            {slot.locked && (
              <span className="font-semibold text-saffron-600">
                Must-visit ·{" "}
              </span>
            )}
            {meta.join(" · ")}
          </p>
        </div>

        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-sandstone-100 sm:h-20 sm:w-32">
          <PlaceImage place={place} sizes="(min-width: 640px) 128px, 80px" iconSize="sm" className="object-cover" />
        </div>

          {/* Every control lives in one menu, so the card stays calm. */}
          <details className="menu relative shrink-0 self-start" ref={closeOnLeave}>
            <summary
              aria-label={`Options for ${place.name}`}
              className="-mr-2 -mt-2 flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-full text-lg leading-none text-ink-soft hover:bg-sandstone-100 [&::-webkit-details-marker]:hidden"
            >
              ⋯
            </summary>
            <div className="menu-body absolute right-0 z-20 mt-1 flex w-52 flex-col rounded-xl border border-sandstone-200 bg-white p-1.5 shadow-lift">
              <Link href={`/map?highlight=${place.id}`} className={menuItem}>View on map</Link>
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
                {slot.locked ? "Unlock" : "Lock as must-visit"}
              </button>
              {!slot.locked && (
                <button type="button" onClick={remove} className={`${menuItem} text-red-700`}>
                  Remove
                </button>
              )}
            </div>
          </details>
      </div>
        {/* Under the photo, so the words get the whole width of a phone. */}
        {slot.reason && <p className="mt-1.5 text-sm leading-snug text-ink-soft sm:max-w-xl">{slot.reason}</p>}
        {/* The day starts wherever the traveller is; after that, from the stop before. */}
        <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1">
          <DirectionsButton quiet to={place} from={previousPlace} className="w-fit" />
          <StopDetails place={place} date={date} phase={slot.phase} previousPlace={previousPlace} />
        </div>
      </div>
    </motion.li>
  );
}
