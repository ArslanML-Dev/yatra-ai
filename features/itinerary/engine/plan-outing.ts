// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Itinerary, ItinerarySlot } from "@/types/itinerary";
import type { Place, PlaceCategory, PriceRange, TimeOfDaySuitability } from "@/types/place";
import type { BudgetTier, OutingFocus } from "@/types/profile";
import { isVegLike, type Dietary, type GroupType } from "@/types/user-preferences";
import { haversineDistanceKm } from "@/lib/geo/distance";
import { isSnack } from "./day-rhythm";

/**
 * Plans one outing that fits the time the person actually has (2 hours,
 * 3 hours, half a day, a full day). Greedy and explainable: start at the
 * best place that is open now, then keep hopping to the best nearby place
 * that still fits the clock, with one food stop when food is wanted.
 */

export interface OutingRequest {
  minutes: number;
  /** Local start hour, 0–23 (fractions allowed, e.g. 9.5 for 9:30). */
  startHour: number;
  focus: OutingFocus;
  moods: PlaceCategory[];
  dietary?: Dietary;
  budgetTier?: BudgetTier;
  group?: GroupType;
  /** Children under 6: no stops over 2 hours, family-friendly first. */
  smallKids?: boolean;
  /** Where the outing starts, e.g. the hotel; the first hop is timed from here. */
  from?: { name: string; coordinates: Place["coordinates"] };
}

/** City driving is slow: about 15 km/h door to door, plus parking/walking. */
const KMH = 15;
const REST_AFTER_LUNCH_MIN = 30;
const HOP_BUFFER_MIN = 10;
const SIGHT_CATEGORIES: PlaceCategory[] = ["heritage", "shopping", "parks", "riverfront_evening", "culture"];

export function travelMinutes(a: Pick<Place, "coordinates">, b: Pick<Place, "coordinates">): number {
  return Math.round((haversineDistanceKm(a.coordinates, b.coordinates) / KMH) * 60) + HOP_BUFFER_MIN;
}

export function timeOfDayAt(hour: number): TimeOfDaySuitability {
  const h = ((hour % 24) + 24) % 24;
  if (h >= 5 && h < 12) return "morning";
  if (h >= 12 && h < 17) return "afternoon";
  if (h >= 17 && h < 21) return "evening";
  return "night";
}

const PRICE_RANK: Record<PriceRange, number> = { free: 0, "₹": 1, "₹₹": 2, "₹₹₹": 3, unknown: 1 };
const TIER_RANK: Record<BudgetTier, number> = { "₹": 1, "₹₹": 2, "₹₹₹": 3 };

function fitsBudget(place: Place, tier: BudgetTier | undefined): boolean {
  if (!tier) return true;
  return PRICE_RANK[place.priceRange ?? "unknown"] <= TIER_RANK[tier];
}

function fitsDiet(place: Place, dietary: Dietary | undefined): boolean {
  if (place.category !== "food") return true;
  // Veg travellers only get places verified as veg-friendly; a kebab house
  // with no verified tag is not a safe guess.
  if (isVegLike(dietary)) return place.dietary === "vegetarian" || place.dietary === "both";
  if (dietary === "non-veg") return place.dietary !== "vegetarian";
  return true;
}

/** Open on arrival and until the visit is done. Food places must suit the
 * time of day (no dinner spot at 10 AM); sights only rule out night. Other
 * time-of-day fit is a preference, applied in scoring. */
export function openAt(place: Place, arriveHour: number): boolean {
  const tod = timeOfDayAt(arriveHour);
  const fits = place.suitableTimesOfDay.length === 0 || place.suitableTimesOfDay.includes(tod);
  if (!fits && (place.category === "food" || tod === "night")) return false;
  const h = place.openingHours;
  if (h?.opensHour !== undefined && h.closesHour !== undefined) {
    const leave = arriveHour + place.estimatedVisitMinutes / 60;
    if (arriveHour < h.opensHour || leave > h.closesHour) return false;
  }
  return true;
}

function score(place: Place, moods: PlaceCategory[], arriveHour: number): number {
  let s = 1;
  if (place.suitableTimesOfDay.includes(timeOfDayAt(arriveHour))) s += 1.5;
  if (moods.includes(place.category)) s += 3;
  if (place.tags.includes("anchor")) s += 1.5;
  if (place.verificationStatus === "VERIFIED_STATIC") s += 0.5;
  if (place.images.length > 0) s += 0.25;
  return s;
}

function formatClock(hour: number): string {
  const h = Math.floor(hour) % 24;
  const m = Math.round((hour - Math.floor(hour)) * 60);
  const hh = ((h + 11) % 12) + 1;
  return `${hh}:${String(m === 60 ? 0 : m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

export function outingLabel(minutes: number): string {
  if (minutes <= 150) return `${Math.round(minutes / 60)}-hour`;
  if (minutes <= 300) return "half-day";
  return "full-day";
}

export function planOuting(allPlaces: Place[], request: OutingRequest): Itinerary {
  const wantsFood = request.focus !== "places";
  const wantsSights = request.focus !== "food";
  const moods = request.moods.filter((m) => m !== "food" && m !== "transport");
  const sightCats = moods.length > 0 ? moods : SIGHT_CATEGORIES;

  const pool = allPlaces.filter(
    (p) =>
      p.category !== "transport" &&
      fitsBudget(p, request.budgetTier) &&
      fitsDiet(p, request.dietary) &&
      !(request.smallKids && p.estimatedVisitMinutes > 120) &&
      ((wantsSights && sightCats.includes(p.category)) || (wantsFood && p.category === "food")),
  );

  const slots: ItinerarySlot[] = [];
  const used = new Set<string>();
  const end = request.startHour + request.minutes / 60;
  let clock = request.startHour;
  let here: Pick<Place, "coordinates" | "name"> | undefined = request.from;
  let foodStops = 0;
  let lastWasFood = false;
  let ateLunch = false;
  let ateDinner = false;
  // One food stop per ~4 hours, at least one when food is wanted; food-only
  // outings are a food trail, so every stop is food.
  const foodTarget = request.focus === "food" ? Infinity : wantsFood ? Math.max(1, Math.floor(request.minutes / 240)) : 0;

  for (let guard = 0; guard < 12; guard++) {
    const elapsed = (clock - request.startHour) * 60;
    // Food comes due once roughly a third of the outing has passed (or right
    // away for a food trail); afterwards sights again.
    // People eat at meal times: lunch from 12:30, dinner from 19:30, even past the
    // per-hours target; never two food stops in a row while sights remain.
    const mealWindow = (clock >= 12.5 && clock < 15 && !ateLunch) || (clock >= 19.5 && clock < 22 && !ateDinner);
    const foodDue: boolean =
      wantsFood &&
      (request.focus === "food" ||
        (!lastWasFood && (mealWindow || (foodStops < foodTarget && elapsed >= request.minutes * (0.3 + 0.4 * foodStops)))));
    const sightsLeft = wantsSights && pool.some((p) => !used.has(p.id) && p.category !== "food");

    const pick = (wantFood: boolean): { place: Place; travel: number } | undefined => {
      let best: { place: Place; travel: number; value: number } | undefined;
      for (const p of pool) {
        if (used.has(p.id) || (p.category === "food") !== wantFood) continue;
        // At lunch or dinner time, a kulfi or chaat stop is not the meal.
        if (wantFood && mealWindow && request.focus !== "food" && isSnack(p)) continue;
        const travel = here ? travelMinutes(here, p) : 0;
        const arrive = clock + travel / 60;
        const visit = p.category === "food" ? Math.min(p.estimatedVisitMinutes, 60) : p.estimatedVisitMinutes;
        // Leave room for a meal still to come when picking a sight.
        const reserve = !wantFood && foodStops < foodTarget && request.focus !== "food" ? 45 : 0;
        if (arrive + (visit + reserve) / 60 > end + 0.1) continue;
        if (!openAt(p, arrive)) continue;
        const kidBonus = request.smallKids && p.tags.includes("family-friendly") ? 1.5 : 0;
        const value = (score(p, request.moods, arrive) + kidBonus) / (1 + travel / 20);
        if (!best || value > best.value) best = { place: p, travel, value };
      }
      return best;
    };

    let next: { place: Place; travel: number } | undefined = foodDue ? pick(true) : undefined;
    if (!next && wantsSights && sightsLeft) next = pick(false);
    if (!next && wantsFood && foodStops < foodTarget) next = pick(true);
    if (!next) break;

    const { place, travel } = next;
    const arrive = clock + travel / 60;
    const visit = place.category === "food" ? Math.min(place.estimatedVisitMinutes, 60) : place.estimatedVisitMinutes;
    const travelNote = here ? ` · ${travel} min from ${here.name}` : "";
    slots.push({
      id: `outing-${slots.length + 1}-${place.id}`,
      timeOfDay: timeOfDayAt(arrive),
      placeId: place.id,
      note: `${formatClock(arrive)} · about ${visit} min${travelNote}`,
      reason: place.whyVisit,
    });
    used.add(place.id);
    if (place.category === "food") {
      foodStops++;
      if (!isSnack(place) && arrive >= 12 && arrive < 15.5) ateLunch = true;
      if (!isSnack(place) && arrive >= 19 && arrive < 22.5) ateDinner = true;
    }
    lastWasFood = place.category === "food";
    here = place;
    clock = arrive + visit / 60;
    // A rest after lunch on longer outings: sit, drink chai, then carry on.
    if (lastWasFood && arrive >= 12 && arrive < 15.5 && request.minutes >= 300) {
      clock += REST_AFTER_LUNCH_MIN / 60;
      slots[slots.length - 1].note += ` · then a ${REST_AFTER_LUNCH_MIN}-min rest`;
    }
  }

  const strictDiet = request.dietary === "vegan" || request.dietary === "jain";
  const dietNote = strictDiet
    ? ` Food stops avoid non-veg places; ask each one for ${request.dietary === "vegan" ? "vegan (no dairy)" : "Jain (no onion or garlic)"} options, since our data can't confirm them.`
    : "";

  return {
    destinationId: "lucknow",
    preferences: {
      destinationId: "lucknow",
      days: 1,
      group: request.group ?? "solo",
      interests: [...new Set([...moods, ...(wantsFood ? (["food"] as PlaceCategory[]) : [])])],
      pace: "moderate",
      budget: null,
      confidence: "high",
      unresolvedFields: [],
      ...(request.dietary && request.dietary !== "no-preference" ? { foodPreferences: { dietary: request.dietary } } : {}),
    },
    days: [
      {
        dayNumber: 1,
        theme: `Your ${outingLabel(request.minutes)} Lucknow plan, from ${formatClock(request.startHour)}`,
        clusterId: "outing",
        slots,
      },
    ],
    generatedAt: new Date().toISOString(),
    disclaimer: dietNote.trim(),
    plannedBy: "rule-based",
  };
}
