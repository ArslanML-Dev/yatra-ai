// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Coordinates, Place, PlaceCategory } from "@/types/place";
import type { Itinerary, ItineraryDay, ItinerarySlot } from "@/types/itinerary";
import { fitsDietary, type Pace, type UserPreferences } from "@/types/user-preferences";
import { haversineDistanceKm } from "@/lib/geo/distance";
import { scorePlace } from "./scoring";
import { DAY_THEMES, type DayTheme } from "./day-themes";
import { isSnack, MEAL_PHASES, openDuring, PHASE_REPRESENTATIVE_HOUR, PHASE_TO_TIME_OF_DAY, type RhythmPhase } from "./day-rhythm";

/** How many sights a day holds. Quick ones (30 minutes or less) come on top. */
export const SIGHTS_BY_PACE: Record<Pace, number> = { relaxed: 2, moderate: 3, packed: 4 };
const QUICK_VISIT_MIN = 30;
export const SIGHT_PHASES: RhythmPhase[] = ["morning", "afternoon", "leisure", "evening"];
/** Past this road distance the whole day is spent away: no meal is planned back in Lucknow. */
export const FAR_TRIP_KM = 60;
/** Nobody crosses the city for a meal, and less so for a snack. */
export const MEAL_RADIUS_KM = 9;
const SNACK_RADIUS_KM = 4;
/** With "just food", a day needs this many kitchens to stand without a sight. */
const KITCHENS_A_DAY = 4;
const CITY_CENTRE: Coordinates = { lat: 26.8505, lng: 80.9425 };

interface GenerateItineraryOptions {
  lockedPlaceIds?: string[];
  /** Regenerating a day: the theme it has now, so it comes back as something else. */
  avoidThemeId?: string;
  /** Regenerating a day: the length of the whole trip, which decides if a day out is fair. */
  tripDays?: number;
}

/** A day being filled. Only a trip out of the city changes how it is filled. */
export interface DayDraft {
  theme: Pick<DayTheme, "tripKm"> | null;
  slots: ItinerarySlot[];
}

interface PlannedDay extends DayDraft {
  theme: DayTheme | null;
}

function createSlotId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `slot-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function makeSlot(place: Place, phase: RhythmPhase | undefined, locked: boolean): ItinerarySlot {
  return {
    id: createSlotId(),
    timeOfDay: phase ? PHASE_TO_TIME_OF_DAY[phase] : place.suitableTimesOfDay[0] ?? "morning",
    ...(phase ? { phase } : {}),
    placeId: place.id,
    note: place.bestTime ?? "Approximate timing — allow extra time to enjoy each stop",
    locked,
  };
}

/** How well a theme suits this traveller. A locked place always wins. */
function scoreTheme(theme: DayTheme, sights: Map<string, Place>, prefs: UserPreferences, tripDays: number, locked: Set<string>): number {
  const stops = theme.stops.flatMap((s) => sights.get(s.id) ?? []);
  const wanted: PlaceCategory[] = prefs.interests.filter((i) => i !== "food" && i !== "transport");
  let score = theme.weight;
  if (stops.some((p) => locked.has(p.id))) score += 1000;
  if (wanted.length > 0) score += (8 * stops.filter((p) => wanted.includes(p.category)).length) / stops.length;
  score += stops.reduce((sum, p) => sum + scorePlace(p, prefs), 0) / stops.length / 4;
  // A theme that lost stops (used on another day, or filtered out) makes a thinner day.
  score -= 6 * (1 - stops.length / theme.stops.length);
  if (tripDays < (theme.minDays ?? 1)) score -= 30;
  const withKids = (prefs.kidsAges?.length ?? 0) > 0;
  if (withKids && theme.kids === "good") score += 4;
  if (withKids && theme.kids === "hard") score -= 8;
  if (prefs.group === "business" && theme.tripKm) score -= 3;
  return score;
}

/** Keeps two days out of the city from landing back to back. */
function spreadTrips(themes: DayTheme[]): DayTheme[] {
  const out = themes.filter((t) => !t.tripKm);
  const trips = themes.filter((t) => t.tripKm);
  const gap = out.length / (trips.length + 1);
  // From the last trip to the first, so an insert never moves the ones still to place.
  for (let i = trips.length - 1; i >= 0; i--) out.splice(Math.floor((i + 1) * gap), 0, trips[i]);
  return out;
}

function chooseThemes(sights: Map<string, Place>, prefs: UserPreferences, tripDays: number, locked: Set<string>, cityOnly: boolean, avoid?: string): DayTheme[] {
  const ranked = DAY_THEMES
    .filter((t) => t.stops.some((s) => sights.has(s.id)) && !(cityOnly && t.tripKm))
    .map((theme) => ({ theme, score: scoreTheme(theme, sights, prefs, tripDays, locked) - (theme.id === avoid ? 40 : 0) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, prefs.days)
    .map((r) => r.theme);
  return spreadTrips(DAY_THEMES.filter((t) => ranked.includes(t)));
}

export const isFoodOnly = (prefs: UserPreferences) => prefs.interests.length > 0 && prefs.interests.every((i) => i === "food");

/** The theme's sights for this pace, one to a part of the day. A sight that is
 * shut at its usual hour moves to a free one when it is open, or is left out. */
function placeSights(theme: DayTheme, sights: Map<string, Place>, cap: number, locked: Set<string>): ItinerarySlot[] {
  const stops = theme.stops.flatMap((s) => {
    const place = sights.get(s.id);
    return place ? [{ place, phase: s.phase }] : [];
  });
  let full = 0;
  const chosen = stops.filter(({ place }) => {
    if (locked.has(place.id) || full < cap) {
      full++;
      return true;
    }
    return cap > 0 && place.estimatedVisitMinutes <= QUICK_VISIT_MIN;
  });
  const taken = new Set<RhythmPhase>(chosen.filter(({ place, phase }) => openDuring(place, phase)).map((c) => c.phase));
  return chosen.flatMap(({ place, phase }) => {
    if (openDuring(place, phase)) return makeSlot(place, phase, locked.has(place.id));
    const other = SIGHT_PHASES.find((ph) => !taken.has(ph) && openDuring(place, ph));
    // A place asked for by name is still placed, by placeLocked.
    if (!other) return [];
    taken.add(other);
    return makeSlot(place, other, locked.has(place.id));
  });
}

export const phaseFree = (day: DayDraft, phase: RhythmPhase) => !day.slots.some((s) => s.phase === phase);

/** The middle of a day's sights: where its meals should be. */
export function centreOf(day: DayDraft, byId: Map<string, Place>): Coordinates {
  const at = day.slots.flatMap((s) => {
    const p = byId.get(s.placeId);
    return p && !p.dayTripKm ? [p.coordinates] : [];
  });
  if (at.length > 0) {
    return { lat: at.reduce((n, c) => n + c.lat, 0) / at.length, lng: at.reduce((n, c) => n + c.lng, 0) / at.length };
  }
  return CITY_CENTRE;
}

/** Puts every place the traveller asked for, and no theme carried, on the nearest day with room. */
export function placeLocked(days: DayDraft[], places: Place[], byId: Map<string, Place>): void {
  for (const place of places) {
    const phases: RhythmPhase[] = place.category === "food" && !isSnack(place) ? (place.mealSlot ? [place.mealSlot] : MEAL_PHASES) : SIGHT_PHASES;
    const open = phases.filter((ph) => openDuring(place, ph));
    const fitting = (day: DayDraft) =>
      open.find((ph) => phaseFree(day, ph) && place.suitableTimesOfDay.includes(PHASE_TO_TIME_OF_DAY[ph])) ?? open.find((ph) => phaseFree(day, ph));
    const near = [...days].sort(
      (a, b) =>
        Number(!fitting(a)) - Number(!fitting(b)) ||
        Number((a.theme?.tripKm ?? 0) > FAR_TRIP_KM) - Number((b.theme?.tripKm ?? 0) > FAR_TRIP_KM) ||
        haversineDistanceKm(centreOf(a, byId), place.coordinates) - haversineDistanceKm(centreOf(b, byId), place.coordinates),
    )[0];
    // On a full day a place asked for by name takes the hour of a sight nobody asked for.
    let phase = fitting(near);
    if (!phase) {
      const giveUp = near.slots.find((s) => !s.locked && s.phase && open.includes(s.phase));
      if (giveUp) near.slots.splice(near.slots.indexOf(giveUp), 1);
      phase = giveUp?.phase ?? open[0];
    }
    near.slots.push(makeSlot(place, phase, true));
  }
}

/**
 * Shares the food places out in rounds, one per day per round, so an early
 * day can't eat a later day's dinner. A meal goes only to a kitchen that
 * serves that meal and is near the day's sights. A meal nobody can fill
 * stays open, and the day card suggests a dish to look for.
 */
export function shareMeals(days: DayDraft[], food: Place[], byId: Map<string, Place>, foodOnly: boolean): void {
  let pool = food;
  const nearest = (day: DayDraft, phase: RhythmPhase, fits: (p: Place) => boolean, maxKm: number) => {
    const centre = centreOf(day, byId);
    return pool
      .filter((p) => fits(p) && openDuring(p, phase))
      .map((place) => ({ place, phase, km: haversineDistanceKm(centre, place.coordinates) }))
      .filter((m) => m.km <= maxKm)
      .sort((a, b) => a.km - b.km)[0];
  };
  const take = (day: DayDraft, pick: { place: Place; phase: RhythmPhase } | undefined) => {
    if (!pick) return;
    day.slots.push(makeSlot(pick.place, pick.phase, false));
    pool = pool.filter((p) => p.id !== pick.place.id);
  };

  for (let round = 0; round < MEAL_PHASES.length; round++) {
    for (const day of days) {
      const km = day.theme?.tripKm ?? 0;
      if (km > FAR_TRIP_KM) continue;
      const open = MEAL_PHASES.filter((ph) => phaseFree(day, ph) && (!km || ph === "dinner"));
      take(day, open.flatMap((ph) => nearest(day, ph, (p) => p.mealSlot === ph, MEAL_RADIUS_KM) ?? []).sort((a, b) => a.km - b.km)[0]);
    }
  }

  const snackPhases: RhythmPhase[] = foodOnly ? ["leisure", "evening", "afternoon", "morning"] : ["leisure", "evening"];
  for (let round = 0; round < (foodOnly ? 2 : 1); round++) {
    for (const day of days) {
      if (day.theme?.tripKm) continue;
      const phase = snackPhases.find((ph) => phaseFree(day, ph));
      if (!phase) continue;
      const fits = (p: Place) => !p.mealSlot && p.suitableTimesOfDay.includes(PHASE_TO_TIME_OF_DAY[phase]);
      take(day, nearest(day, phase, fits, foodOnly ? MEAL_RADIUS_KM : SNACK_RADIUS_KM));
    }
  }
}

const TIME_OF_DAY_HOUR: Record<ItinerarySlot["timeOfDay"], number> = { morning: 10.5, afternoon: 15.5, evening: 18.5, night: 20 };

export function byClock(slots: ItinerarySlot[]): ItinerarySlot[] {
  const hour = (s: ItinerarySlot) => (s.phase ? PHASE_REPRESENTATIVE_HOUR[s.phase] : TIME_OF_DAY_HOUR[s.timeOfDay]);
  return [...slots].sort((a, b) => hour(a) - hour(b));
}

/** Name and story of a day. A day of only food is named after its first and last kitchen. */
function describe(day: PlannedDay, slots: ItinerarySlot[], byId: Map<string, Place>, foodOnly: boolean): Pick<ItineraryDay, "theme" | "about"> {
  const names = slots.flatMap((s) => byId.get(s.placeId)?.name ?? []);
  if (foodOnly && names.length > 1 && slots.every((s) => byId.get(s.placeId)?.category === "food")) {
    return { theme: `${names[0]} to ${names[names.length - 1]}`, about: `${names.length} places to eat and nothing else on the list. Order small and share.` };
  }
  if (day.theme) return { theme: day.theme.title, about: day.theme.about };
  return { theme: "A free day", about: "Nothing new is planned. Go back to the place you liked most." };
}

/**
 * Plans a trip of 1 to 15 days. Each day takes one theme (day-themes.ts),
 * chosen for this traveller and never used twice; then its sights by pace;
 * then meals near those sights.
 *
 * Interests rank the themes, they do not remove them: someone who picks only
 * markets gets market days first, and other kinds of day once those run out.
 */
export function generateItinerary(allPlaces: Place[], requested: UserPreferences, options: GenerateItineraryOptions = {}): Itinerary {
  // Small kids get a relaxed day whatever pace was asked for.
  const preferences: UserPreferences = requested.kidsAges?.some((a) => a < 6) ? { ...requested, pace: "relaxed" } : requested;
  const locked = new Set(options.lockedPlaceIds ?? []);
  // Veg travellers never get a non-veg (or unverified) food stop, unless they locked it themselves.
  // Something sold only in winter is the traveller's own choice: the plan may be for June.
  const places = allPlaces.filter((p) => locked.has(p.id) || (!p.tags.includes("winter-only") && fitsDietary(p, preferences.foodPreferences?.dietary)));
  const byId = new Map(places.map((p) => [p.id, p]));
  const sights = new Map(places.filter((p) => p.category !== "food" && p.category !== "transport").map((p) => [p.id, p]));
  const tripDays = options.tripDays ?? preferences.days;
  const foodOnly = isFoodOnly(preferences);
  const kitchens = places.filter((p) => p.category === "food").length;
  const onlyKitchens = foodOnly && kitchens / tripDays >= KITCHENS_A_DAY;
  const cap = onlyKitchens ? 0 : foodOnly ? 1 : SIGHTS_BY_PACE[preferences.pace];

  const themes = chooseThemes(sights, preferences, tripDays, locked, onlyKitchens, options.avoidThemeId);
  const days: PlannedDay[] = Array.from({ length: preferences.days }, (_, i) => ({ theme: themes[i] ?? null, slots: [] }));
  // With no sights to place, meals still gather around the theme's part of the city.
  const anchors = new Map<PlannedDay, ItinerarySlot[]>();
  for (const day of days) {
    if (!day.theme) continue;
    day.slots = placeSights(day.theme, sights, cap, locked);
    if (day.slots.length === 0) {
      const anchor = placeSights(day.theme, sights, 1, locked).map((s) => ({ ...s, phase: undefined }));
      anchors.set(day, anchor);
      day.slots = [...anchor];
    }
  }

  const placed = new Set(days.flatMap((d) => d.slots.filter((s) => s.locked).map((s) => s.placeId)));
  placeLocked(days, places.filter((p) => locked.has(p.id) && !placed.has(p.id)), byId);

  const wantsFood = preferences.interests.length === 0 || preferences.interests.includes("food");
  if (wantsFood) {
    const used = new Set(days.flatMap((d) => d.slots.map((s) => s.placeId)));
    shareMeals(days, places.filter((p) => p.category === "food" && !used.has(p.id)), byId, foodOnly);
  }
  for (const [day, anchor] of anchors) day.slots = day.slots.filter((s) => !anchor.some((a) => a.id === s.id));

  return {
    destinationId: preferences.destinationId,
    preferences,
    days: days.map((day, i) => {
      const slots = byClock(day.slots);
      return { dayNumber: i + 1, ...describe(day, slots, byId, foodOnly), clusterId: day.theme?.id ?? "free", slots };
    }),
    generatedAt: new Date().toISOString(),
    disclaimer: "",
  };
}
