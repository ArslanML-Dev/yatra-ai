// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { ItineraryDay, ItinerarySlot } from "@/types/itinerary";
import type { Place } from "@/types/place";
import { fitsDietary, isVegLike } from "@/types/user-preferences";
import type { Trip } from "@/types/trip";
import { haversineDistanceKm } from "@/lib/geo/distance";
import { isRainy, type DayAirQuality, type DayWeather } from "@/lib/weather/open-meteo";
import { simulateTrip } from "./trip-actions";
import { bestDayOrder, pathKm } from "./route-order";
import { closureOn, WEEKDAYS, weekdayOf } from "./closures";
import { isSnack } from "@/features/itinerary/engine/day-rhythm";

export type ProposalKind = "closure" | "rain" | "air" | "heat" | "meal" | "pacing" | "route";

/** One automatic suggestion. `trip` is the ready-to-accept result, or
 * null when it's information only (nothing safe to change). */
export interface Proposal {
  id: string;
  kind: ProposalKind;
  dayNumber: number;
  title: string;
  changes: string[];
  trip: Trip | null;
}

export interface CheckInput {
  trip: Trip;
  places: Place[];
  weather?: DayWeather[];
  air?: DayAirQuality[];
}

// Open-air / covered, read straight from each place's subcategory.
const OPEN_AIR = new Set(["urban-park", "memorial-park", "riverfront", "gateway", "clock-tower", "ruins"]);
const COVERED = new Set(["mall"]);
// Travel estimate, labelled approximate everywhere: straight line × 1.3 at 15 km/h.
const DETOUR = 1.3;
const CITY_KMH = 15;
// Pacing: over 9 h of visits + travel (or 7 stops) is packed; lighten to 7.5 h.
const PACKED_MINUTES = 540;
const LIGHT_MINUTES = 450;
const MAX_STOPS = 7;

/** YYYY-MM-DD of a trip day, from the trip's start date. */
export function tripDayDate(startDate: string, dayNumber: number): string {
  const d = new Date(`${startDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dayNumber - 1);
  return d.toISOString().slice(0, 10);
}

// The part of a hop past 15 km is highway, not city lanes.
const CITY_KM = 15;
const HIGHWAY_KMH = 50;

export const travelMinutes = (km: number) => {
  const road = km * DETOUR;
  return Math.round((Math.min(road, CITY_KM) / CITY_KMH + Math.max(0, road - CITY_KM) / HIGHWAY_KMH) * 60);
};

const proposal = (kind: ProposalKind, dayNumber: number, title: string, changes: string[], trip: Trip | null): Proposal => ({
  id: `${kind}-${dayNumber}-${changes.join("|")}`,
  kind,
  dayNumber,
  title,
  changes,
  trip,
});

function tripPlaceIds(trip: Trip): Set<string> {
  return new Set(trip.itinerary.days.flatMap((d) => d.slots.map((s) => s.placeId)));
}

/** Minutes of visits plus estimated travel for one day. */
export function dayLoadMinutes(day: ItineraryDay, byId: Map<string, Place>): number {
  const visits = day.slots.reduce((sum, s) => sum + (byId.get(s.placeId)?.estimatedVisitMinutes ?? 0), 0);
  return visits + travelMinutes(pathKm(day.slots, byId));
}

/** Other day with the fewest stops among `days`, or undefined. */
function lightestDay(days: ItineraryDay[]): ItineraryDay | undefined {
  return [...days].sort((a, b) => a.slots.length - b.slots.length)[0];
}

// --- Closures -----------------------------------------------------------

function closureChecks({ trip }: CheckInput, byId: Map<string, Place>): Proposal[] {
  const start = trip.startDate;
  if (!start) return [];
  const out: Proposal[] = [];
  for (const day of trip.itinerary.days) {
    const weekday = weekdayOf(tripDayDate(start, day.dayNumber));
    for (const slot of day.slots) {
      const place = byId.get(slot.placeId);
      const status = place && closureOn(place, tripDayDate(start, day.dayNumber));
      if (!place || !status) continue;
      const verified = status === "closed";

      const closedOn = (d: ItineraryDay) => closureOn(place, tripDayDate(start, d.dayNumber)) !== null;
      const target = lightestDay(trip.itinerary.days.filter((d) => d.dayNumber !== day.dayNumber && !closedOn(d)));
      const title = verified
        ? `Day ${day.dayNumber}: ${place.name} is closed on ${WEEKDAYS[weekday]}s`
        : `Day ${day.dayNumber}: ${place.name} is reportedly closed on ${WEEKDAYS[weekday]}s (not verified)`;
      const changes = target
        ? [`Move ${place.name} to Day ${target.dayNumber} (${WEEKDAYS[weekdayOf(tripDayDate(start, target.dayNumber))]})`]
        : ["No other day in your trip avoids it — confirm locally before you go."];
      const next = target ? simulateTrip(trip, (a) => a.moveStopToDay(slot.id, target.dayNumber)) : null;
      out.push(proposal("closure", day.dayNumber, title, changes, next));
    }
  }
  return out;
}

// --- Rain ---------------------------------------------------------------

function rainChecks({ trip, places, weather }: CheckInput, byId: Map<string, Place>): Proposal[] {
  const start = trip.startDate;
  if (!start || !weather?.length) return [];
  const forecastFor = (dayNumber: number) => weather.find((w) => w.date === tripDayDate(start, dayNumber));
  const out: Proposal[] = [];

  for (const day of trip.itinerary.days) {
    const w = forecastFor(day.dayNumber);
    if (!w || !isRainy(w)) continue;
    const openAir = day.slots.filter((s) => OPEN_AIR.has(byId.get(s.placeId)?.subcategory ?? ""));
    if (openAir.length === 0) continue;

    const dryDays = trip.itinerary.days.filter((d) => {
      const f = d.dayNumber !== day.dayNumber ? forecastFor(d.dayNumber) : undefined;
      return f !== undefined && !isRainy(f);
    });
    const counts = new Map(dryDays.map((d) => [d.dayNumber, d.slots.length]));
    const used = tripPlaceIds(trip);
    const covered = places.filter((p) => COVERED.has(p.subcategory ?? "") && !used.has(p.id));
    const changes: string[] = [];

    const next = simulateTrip(trip, (a) => {
      for (const slot of openAir) {
        const place = byId.get(slot.placeId)!;
        const name = place.name;
        if (slot.locked) {
          // The user pinned this stop to this day; don't move or swap it.
          changes.push(`${name} is locked to Day ${day.dayNumber}: keep it, but plan for rain`);
          continue;
        }
        // Dry days that don't fall on one of this place's closing days.
        const open = [...counts.entries()].filter(([d]) => !closureOn(place, tripDayDate(start, d)));
        if (open.length > 0) {
          const [target] = open.sort((x, y) => x[1] - y[1])[0];
          a.moveStopToDay(slot.id, target);
          counts.set(target, counts.get(target)! + 1);
          changes.push(`Move ${name} to Day ${target} (forecast dry)`);
        } else if (covered.length > 0) {
          const alt = covered.shift()!;
          a.replaceStop(slot.id, alt);
          changes.push(`Swap ${name} for ${alt.name} (covered)`);
        } else {
          changes.push(`${name}: no covered alternative in our data`);
        }
      }
    });
    const forecast = [w.rainChance !== undefined ? `${w.rainChance}% chance` : "", w.rainMm !== undefined ? `${w.rainMm} mm` : ""]
      .filter(Boolean)
      .join(", ");
    out.push(proposal("rain", day.dayNumber, `Day ${day.dayNumber}: rain likely (${forecast})`, changes, next === trip ? null : next));
  }
  return out;
}

// --- Air quality and temperature -----------------------------------------
// Advice first; a change to the plan is only ever offered, never applied.

const POOR_AQI = 150;
const SENSITIVE_AQI = 100;
const HOT_C = 38;
const COLD_C = 8;

const isOutdoor = (p?: Place) =>
  Boolean(p && (OPEN_AIR.has(p.subcategory ?? "") || p.category === "parks" || p.category === "riverfront_evening"));

function airChecks({ trip, air }: CheckInput, byId: Map<string, Place>): Proposal[] {
  const start = trip.startDate;
  if (!start || !air?.length) return [];
  const aqiOf = (n: number) => air.find((a) => a.date === tripDayDate(start, n))?.maxAqi;
  const kids = (trip.itinerary.preferences.kidsAges ?? []).length > 0 || trip.itinerary.preferences.group === "family";
  const out: Proposal[] = [];

  for (const day of trip.itinerary.days) {
    const aqi = aqiOf(day.dayNumber);
    if (aqi === undefined || aqi < SENSITIVE_AQI) continue;
    if (aqi < POOR_AQI) {
      if (kids) {
        out.push(proposal("air", day.dayNumber, `Day ${day.dayNumber}: air is so-so (AQI ${aqi})`, ["Carry a mask for kids and elders, and skip heavy exercise outdoors"], null));
      }
      continue;
    }
    const outdoor = day.slots.filter((s) => !s.locked && isOutdoor(byId.get(s.placeId)));
    const cleaner = trip.itinerary.days
      .filter((d) => d.dayNumber !== day.dayNumber && (aqiOf(d.dayNumber) ?? Infinity) < POOR_AQI)
      .sort((a, b) => (aqiOf(a.dayNumber) ?? 0) - (aqiOf(b.dayNumber) ?? 0))[0];
    const changes = ["Wear an N95 mask outdoors; mornings are usually the worst"];
    if (kids) changes.push("Keep kids indoors early in the day");
    let next: Trip | null = null;
    if (outdoor.length > 0 && cleaner) {
      for (const s of outdoor) changes.push(`Move ${byId.get(s.placeId)!.name} to Day ${cleaner.dayNumber} (AQI ${aqiOf(cleaner.dayNumber)})`);
      next = simulateTrip(trip, (a) => outdoor.forEach((s) => a.moveStopToDay(s.id, cleaner.dayNumber)));
    }
    out.push(proposal("air", day.dayNumber, `Day ${day.dayNumber}: poor air (AQI ${aqi})`, changes, next));
  }
  return out;
}

function heatChecks({ trip, weather }: CheckInput, byId: Map<string, Place>): Proposal[] {
  const start = trip.startDate;
  if (!start || !weather?.length) return [];
  const out: Proposal[] = [];
  for (const day of trip.itinerary.days) {
    const w = weather.find((x) => x.date === tripDayDate(start, day.dayNumber));
    if (!w) continue;
    const outdoor = day.slots.some((s) => isOutdoor(byId.get(s.placeId)));
    if (w.tempMax !== undefined && w.tempMax >= HOT_C) {
      out.push(
        proposal("heat", day.dayNumber, `Day ${day.dayNumber}: very hot (${Math.round(w.tempMax)}°C)`, [
          "Carry water and a cap; ORS if you feel dizzy",
          outdoor ? "Do the open-air stops before 11 AM or after 5 PM" : "Stay indoors between 12 and 4 PM",
        ], null),
      );
    } else if (w.tempMin !== undefined && w.tempMin <= COLD_C) {
      out.push(
        proposal("heat", day.dayNumber, `Day ${day.dayNumber}: cold morning (${Math.round(w.tempMin)}°C)`, [
          "Wear layers; it warms up by noon",
          "Winter fog can delay early trains and flights, so keep a buffer",
        ], null),
      );
    }
  }
  return out;
}

// --- Meals --------------------------------------------------------------

const isMeal = (p?: Place) => p?.category === "food" && !isSnack(p);
const isLunch = (s: ItinerarySlot, p?: Place) => p?.mealSlot === "lunch" || (isMeal(p) && s.timeOfDay === "afternoon");
const isDinner = (s: ItinerarySlot, p?: Place) =>
  p?.mealSlot === "dinner" || (isMeal(p) && (s.timeOfDay === "evening" || s.timeOfDay === "night"));

function mealChecks({ trip, places }: CheckInput, byId: Map<string, Place>): Proposal[] {
  const veg = isVegLike(trip.itinerary.preferences.foodPreferences?.dietary);
  const used = tripPlaceIds(trip);
  const out: Proposal[] = [];

  for (const day of trip.itinerary.days) {
    if (day.slots.length < 2) continue;
    const needLunch = !day.slots.some((s) => isLunch(s, byId.get(s.placeId)));
    const needDinner = !day.slots.some((s) => isDinner(s, byId.get(s.placeId)));
    if (!needLunch && !needDinner) continue;

    // Nearest unused food place to `anchor`, preferring the right meal.
    const pick = (meal: "lunch" | "dinner", anchor: Place, exclude?: string) =>
      places
        .filter((p) => p.category === "food" && !used.has(p.id) && p.id !== exclude && !(veg && !fitsDietary(p, "veg")))
        .sort(
          (a, b) =>
            Number(b.mealSlot === meal) - Number(a.mealSlot === meal) ||
            haversineDistanceKm(anchor.coordinates, a.coordinates) - haversineDistanceKm(anchor.coordinates, b.coordinates),
        )[0];
    const km = (a: Place, b: Place) => haversineDistanceKm(a.coordinates, b.coordinates).toFixed(1);

    const changes: string[] = [];
    let lunch: Place | undefined;
    const lunchIndex = Math.max(1, day.slots.filter((s) => s.timeOfDay === "morning").length);
    const next = simulateTrip(trip, (a) => {
      if (needLunch) {
        const anchor = byId.get(day.slots[lunchIndex - 1].placeId);
        lunch = anchor && pick("lunch", anchor);
        if (anchor && lunch) {
          a.addStop(day.dayNumber, lunch, lunchIndex);
          changes.push(`Lunch at ${lunch.name}, ${km(anchor, lunch)} km from ${anchor.name}`);
        }
      }
      if (needDinner) {
        const anchor = byId.get(day.slots[day.slots.length - 1].placeId);
        const dinner = anchor && pick("dinner", anchor, lunch?.id);
        if (anchor && dinner) {
          a.addStop(day.dayNumber, dinner);
          changes.push(`Dinner at ${dinner.name}, ${km(anchor, dinner)} km from ${anchor.name}`);
        }
      }
    });
    if (changes.length === 0) continue;
    const meals = [needLunch && "lunch", needDinner && "dinner"].filter(Boolean).join(" and ");
    out.push(proposal("meal", day.dayNumber, `Day ${day.dayNumber}: no ${meals} planned`, changes, next));
  }
  return out;
}

// --- Pacing -------------------------------------------------------------

function pacingChecks({ trip }: CheckInput, byId: Map<string, Place>): Proposal[] {
  const out: Proposal[] = [];
  for (const day of trip.itinerary.days) {
    const load = dayLoadMinutes(day, byId);
    if (load <= PACKED_MINUTES && day.slots.length <= MAX_STOPS) continue;

    let current = trip;
    const changes: string[] = [];
    const findDay = (t: Trip, n: number) => t.itinerary.days.find((d) => d.dayNumber === n)!;
    // Lightest-priority first: the last unlocked, non-food stops.
    const candidates = [...day.slots].reverse().filter((s) => !s.locked && byId.get(s.placeId)?.category !== "food");
    for (const slot of candidates) {
      const today = findDay(current, day.dayNumber);
      if (dayLoadMinutes(today, byId) <= LIGHT_MINUTES && today.slots.length <= MAX_STOPS) break;
      const place = byId.get(slot.placeId)!;
      const target = current.itinerary.days
        .filter(
          (d) =>
            d.dayNumber !== day.dayNumber &&
            d.slots.length < MAX_STOPS &&
            dayLoadMinutes(d, byId) + place.estimatedVisitMinutes <= LIGHT_MINUTES,
        )
        .sort((a, b) => dayLoadMinutes(a, byId) - dayLoadMinutes(b, byId))[0];
      current = simulateTrip(current, (a) => (target ? a.moveStopToDay(slot.id, target.dayNumber) : a.removeStop(slot.id)));
      changes.push(target ? `Move ${place.name} to Day ${target.dayNumber}` : `Drop ${place.name}`);
    }
    if (changes.length === 0) continue;
    const hours = (load / 60).toFixed(1);
    out.push(
      proposal("pacing", day.dayNumber, `Day ${day.dayNumber} looks packed (~${hours} h of visits and travel, approximate)`, changes, current),
    );
  }
  return out;
}

// --- Route order --------------------------------------------------------

function routeChecks({ trip }: CheckInput, byId: Map<string, Place>): Proposal[] {
  const out: Proposal[] = [];
  for (const day of trip.itinerary.days) {
    const order = bestDayOrder(day.slots, byId);
    if (!order) continue;
    const slotById = new Map(day.slots.map((s) => [s.id, s]));
    const names = order.slotIds.map((id) => byId.get(slotById.get(id)!.placeId)?.name ?? "?");
    const saved = order.beforeKm - order.afterKm;
    const changes = [
      `New order: ${names.join(" → ")}`,
      `${order.beforeKm.toFixed(1)} → ${order.afterKm.toFixed(1)} km straight-line, about ${travelMinutes(saved)} min less travel (approximate)`,
    ];
    const next = simulateTrip(trip, (a) => a.setDayOrder(day.dayNumber, order.slotIds));
    out.push(proposal("route", day.dayNumber, `Day ${day.dayNumber}: a shorter order for your stops`, changes, next));
  }
  return out;
}

/** Every automatic check, most urgent first. Each proposal is built from
 * the current trip independently; accepting one re-runs the checks. */
export function runTripChecks(input: CheckInput): Proposal[] {
  const byId = new Map(input.places.map((p) => [p.id, p]));
  return [closureChecks, rainChecks, airChecks, heatChecks, mealChecks, pacingChecks, routeChecks].flatMap((check) => check(input, byId));
}
