// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { ItineraryDay } from "@/types/itinerary";
import type { Place, TimeOfDaySuitability } from "@/types/place";
import type { UserPreferences } from "@/types/user-preferences";
import { haversineDistanceKm } from "@/lib/geo/distance";
import { isSnack, PHASE_REPRESENTATIVE_HOUR, PHASE_TO_TIME_OF_DAY, type RhythmPhase } from "./day-rhythm";
import {
  byClock,
  centreOf,
  FAR_TRIP_KM,
  generateItinerary,
  isFoodOnly,
  makeSlot,
  MEAL_RADIUS_KM,
  phaseFree,
  placeLocked,
  shareMeals,
  SIGHT_PHASES,
  SIGHTS_BY_PACE,
  type DayDraft,
} from "./generate-itinerary";

/** A day as Gemini proposes it. Nothing in it is trusted yet. */
export interface ProposedDay {
  theme: string;
  about?: string;
  slots: { placeId: string; timeOfDay: TimeOfDaySuitability; reason: string }[];
}

/** Sights of one city day stay this close to its first one. */
const DAY_SPREAD_KM = 9;
/** Stops of one day out of the city, e.g. Bithoor and Kanpur. */
const TRIP_SPREAD_KM = 25;
/** Shorter trips stay in the city, unless the traveller named the place. */
const MIN_DAYS_FOR_TRIP = 4;
const QUICK_VISIT_MIN = 30;

interface CheckedDay extends DayDraft {
  title?: string;
  about?: string;
}

/** Open when the visit starts and until it ends. Unknown hours pass. */
export function openDuring(place: Place, phase: RhythmPhase): boolean {
  const { opensHour, closesHour } = place.openingHours ?? {};
  if (opensHour === undefined || closesHour === undefined) return true;
  const start = PHASE_REPRESENTATIVE_HOUR[phase];
  return start >= opensHour && start + place.estimatedVisitMinutes / 60 <= closesHour;
}

/** The free part of the day for a place: the proposed one if it works, else another that does. */
function phaseFor(day: DayDraft, place: Place, wanted: TimeOfDaySuitability): RhythmPhase | undefined {
  let phases: RhythmPhase[] = SIGHT_PHASES;
  if (place.mealSlot) phases = [place.mealSlot];
  else if (isSnack(place)) phases = ["leisure", "evening", "afternoon"];
  else if (place.category === "food") phases = ["lunch", "dinner"];
  const suits = (ph: RhythmPhase) =>
    Boolean(place.mealSlot) || place.suitableTimesOfDay.length === 0 || place.suitableTimesOfDay.includes(PHASE_TO_TIME_OF_DAY[ph]);
  const usable = phases.filter((ph) => phaseFree(day, ph) && openDuring(place, ph) && suits(ph));
  return usable.find((ph) => PHASE_TO_TIME_OF_DAY[ph] === wanted) ?? usable[0];
}

const firstSentence = (text: string) => text.split(/(?<=[.!?])\s/)[0];

/**
 * The rule engine's check of a plan Gemini proposed. A stop stays only if the
 * place is real, new to the trip, in the pool (diet and budget), open at that
 * hour and near the rest of its day. The engine then adds missing meals and
 * any place asked for by name, and plans a day itself when too little is left.
 *
 * Null when more than half the days would be the engine's own: then the
 * caller uses the engine's whole plan, which fits together better.
 */
export function checkPlan(proposed: ProposedDay[], prefs: UserPreferences, pool: Place[], lockedIds: string[] = []): ItineraryDay[] | null {
  const byId = new Map(pool.map((p) => [p.id, p]));
  const locked = new Set(lockedIds.filter((id) => byId.has(id)));
  const used = new Set<string>();
  const foodOnly = isFoodOnly(prefs);
  const wantsFood = prefs.interests.length === 0 || prefs.interests.includes("food");
  const pace = prefs.kidsAges?.some((a) => a < 6) ? "relaxed" : prefs.pace;
  const cap = foodOnly ? 1 : SIGHTS_BY_PACE[pace];

  const checked: (CheckedDay | null)[] = [];
  for (let i = 0; i < prefs.days; i++) {
    const day = checkDay(proposed[i], Boolean(checked[i - 1]?.theme));
    for (const slot of day?.slots ?? []) used.add(slot.placeId);
    checked.push(day);
  }

  function checkDay(ai: ProposedDay | undefined, dayBeforeWasTrip: boolean): CheckedDay | null {
    if (!ai) return null;
    const stops = ai.slots.flatMap((s) => {
      const place = byId.get(s.placeId);
      return place && !used.has(place.id) ? [{ ...s, place }] : [];
    });
    const trip = dayBeforeWasTrip
      ? undefined
      : stops.find(({ place }) => place.dayTripKm && (prefs.days >= MIN_DAYS_FOR_TRIP || locked.has(place.id)))?.place;
    const day: CheckedDay = {
      theme: trip ? { tripKm: trip.dayTripKm } : null,
      slots: [],
      title: ai.theme.trim().slice(0, 80),
      about: ai.about?.trim().slice(0, 240) || undefined,
    };
    const add = (place: Place, wanted: TimeOfDaySuitability, reason: string) => {
      const phase = phaseFor(day, place, wanted);
      if (!phase || day.slots.some((s) => s.placeId === place.id)) return false;
      day.slots.push({ ...makeSlot(place, phase, locked.has(place.id)), reason: reason.trim().slice(0, 160) || firstSentence(place.whyVisit) });
      return true;
    };

    // Sights first, because meals are chosen near them.
    let anchor: Place | undefined = trip;
    let sights = 0;
    for (const { place, timeOfDay, reason } of stops) {
      if (place.category === "food" || Boolean(place.dayTripKm) !== Boolean(trip)) continue;
      if (anchor && haversineDistanceKm(anchor.coordinates, place.coordinates) > (trip ? TRIP_SPREAD_KM : DAY_SPREAD_KM)) continue;
      const full = sights >= cap && !locked.has(place.id) && place.estimatedVisitMinutes > QUICK_VISIT_MIN;
      if (full || !add(place, timeOfDay, reason)) continue;
      anchor ??= place;
      sights++;
    }
    const far = (trip?.dayTripKm ?? 0) > FAR_TRIP_KM;
    for (const { place, timeOfDay, reason } of stops) {
      if (place.category !== "food" || far || (!wantsFood && !locked.has(place.id))) continue;
      if (trip && place.mealSlot !== "dinner") continue;
      if (haversineDistanceKm(centreOf(day, byId), place.coordinates) <= MEAL_RADIUS_KM) add(place, timeOfDay, reason);
    }
    const enough = foodOnly ? day.slots.length >= 2 : trip ? sights >= 1 : sights >= Math.min(2, cap);
    return enough ? day : null;
  }

  const gaps = checked.filter((d) => !d).length;
  if (gaps * 2 > prefs.days) return null;

  // The engine plans every missing day in one go, so no two get the same theme.
  const missing = [...locked].filter((id) => !used.has(id));
  const spare = pool.filter((p) => !used.has(p.id) && (!p.dayTripKm || locked.has(p.id)));
  const own = gaps > 0 ? generateItinerary(spare, { ...prefs, days: gaps }, { lockedPlaceIds: missing, tripDays: prefs.days }).days : [];
  for (const slot of own.flatMap((d) => d.slots)) used.add(slot.placeId);
  if (!foodOnly && own.some((d) => !d.slots.some((s) => byId.get(s.placeId)?.category !== "food"))) return null;

  const fromAi = checked.filter((d): d is CheckedDay => d !== null);
  placeLocked(fromAi, pool.filter((p) => locked.has(p.id) && !used.has(p.id)), byId);
  if (wantsFood) {
    const eaten = new Set([...used, ...fromAi.flatMap((d) => d.slots.map((s) => s.placeId))]);
    shareMeals(fromAi, pool.filter((p) => p.category === "food" && !eaten.has(p.id)), byId, foodOnly);
  }

  return checked.map((day, i) => {
    const base = day ? { theme: day.title || undefined, about: day.about, clusterId: "ai", slots: byClock(day.slots) } : own.shift()!;
    const slots = base.slots.map((s) => ({ ...s, reason: s.reason ?? firstSentence(byId.get(s.placeId)?.whyVisit ?? "") }));
    return { ...base, dayNumber: i + 1, slots };
  });
}
