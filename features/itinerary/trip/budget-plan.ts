// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Itinerary } from "@/types/itinerary";
import type { Coordinates, Place, PriceRange } from "@/types/place";
import type { GroupType } from "@/types/user-preferences";
import type { BudgetTier as ProfileBudgetTier } from "@/types/profile";
import { STAY_AREAS, type StayArea } from "@/features/hotels/lib/areas";
import type { HotelClass } from "@/features/hotels/lib/hotel-class";
import { fareRanges, roadKm } from "@/features/transport/lib/fare";
import { chooseRide, RIDE_NAME, travellerFrom } from "@/features/transport/lib/choose-ride";
import { PHASE_REPRESENTATIVE_HOUR } from "@/features/itinerary/engine/day-rhythm";

/**
 * The trip budget, built from the actual stops in the plan: each meal,
 * each ticket, each ride between stops and each night's stay. Every rate
 * here is Yatranama's own typical-2026 Lucknow estimate (not live prices),
 * and the screen says so. Pure functions, so the UI can recompute the
 * whole plan on every tap and price "what if" levers the same way.
 */

export type BudgetStyle = "budget" | "moderate" | "premium";
export type RideMode = "smart" | "shared" | "auto" | "cab";
export type CostCategory = "stay" | "food" | "transport" | "tickets" | "extras";

export const COST_CATEGORIES: CostCategory[] = ["stay", "food", "transport", "tickets", "extras"];

export const CATEGORY_LABEL: Record<CostCategory, string> = {
  stay: "Stay",
  food: "Food",
  transport: "Getting around",
  tickets: "Tickets",
  extras: "Shopping & extras",
};

export const STYLE_LABEL: Record<BudgetStyle, string> = {
  budget: "Budget",
  moderate: "Comfort",
  premium: "Premium",
};

export const RIDE_LABEL: Record<RideMode, string> = {
  smart: "Best per hop",
  shared: "Shared e-rickshaw",
  auto: "Auto",
  cab: "App cab",
};

export interface BudgetSettings {
  people: number;
  style: BudgetStyle;
  ride: RideMode;
  nights: number;
  /** Stay already paid for, or staying with family: stay costs ₹0. */
  stayBooked: boolean;
  /** Stay area id from STAY_AREAS. */
  areaId: string;
  /** A room price the traveller found for this hotel, used instead of our estimate. */
  roomPrice?: { hotel: string; amount: number } | null;
  /** The traveller's total budget for the whole group, or null. */
  budget: number | null;
}

export interface CostLine {
  category: CostCategory;
  label: string;
  amount: number;
  /** True when the price comes from verified place data, not a typical rate. */
  verified: boolean;
}

export interface DayCost {
  dayNumber: number;
  lines: CostLine[];
  total: number;
  byCategory: Record<CostCategory, number>;
}

export interface BudgetPlan {
  settings: BudgetSettings;
  days: DayCost[];
  total: number;
  perPerson: number;
  perDay: number;
  byCategory: Record<CostCategory, number>;
  rooms: number;
  nightly: number;
  area: StayArea;
  /** Positive = left to spend; negative = over budget. Null with no budget. */
  remaining: number | null;
}

// --- Typical rates (₹, per person unless noted) ---------------------------

const MEAL_BY_PRICE: Partial<Record<PriceRange, number>> = { free: 0, "₹": 150, "₹₹": 400, "₹₹₹": 900 };
const MEAL_BY_STYLE: Record<BudgetStyle, number> = { budget: 150, moderate: 350, premium: 800 };
/** A meal the plan has no food stop for, eaten wherever you are. */
const SIDE_MEAL_BY_STYLE: Record<BudgetStyle, number> = { budget: 120, moderate: 250, premium: 600 };
const TICKET_BY_PRICE: Partial<Record<PriceRange, number>> = { free: 0, "₹": 50, "₹₹": 200, "₹₹₹": 500 };
/** Unverified entry: most Lucknow monuments charge Indian visitors about ₹50. */
const TICKET_UNKNOWN: Partial<Record<Place["category"], number>> = { heritage: 50, culture: 50, parks: 20 };
const SHOPPING_BY_STYLE: Record<BudgetStyle, number> = { budget: 300, moderate: 800, premium: 2000 };
/** Water, snacks, tips, small surprises. */
const DAILY_EXTRAS_BY_STYLE: Record<BudgetStyle, number> = { budget: 80, moderate: 150, premium: 300 };
const SEATS = { auto: 3, cab: 4 } as const;
/** With no hotel picked, assume this ride to the first stop and back. */
const DEFAULT_HOTEL_HOP_KM = 4;
const MEALS = ["breakfast", "lunch", "dinner"] as const;

const GROUP_SIZE: Record<GroupType, number> = { solo: 1, couple: 2, family: 4, friends: 4, business: 1 };

export const STYLE_FROM_PROFILE: Record<ProfileBudgetTier, BudgetStyle> = { "₹": "budget", "₹₹": "moderate", "₹₹₹": "premium" };

const round10 = (n: number) => Math.round(n / 10) * 10;
const emptyByCategory = (): Record<CostCategory, number> => ({ stay: 0, food: 0, transport: 0, tickets: 0, extras: 0 });

export function nearestArea(at: Coordinates | null | undefined): StayArea {
  if (!at) return STAY_AREAS[0];
  return [...STAY_AREAS].sort((a, b) => roadKm(at, a.center) - roadKm(at, b.center))[0];
}

/** Typical nightly room rate for a style in an area (midpoint of the band). */
export function nightlyRate(area: StayArea, style: BudgetStyle): number {
  const order: BudgetStyle[] = ["budget", "moderate", "premium"];
  const wanted = order.indexOf(style);
  const band = [...area.prices].sort(
    (a, b) =>
      Math.abs(order.indexOf(styleOfTier(a.tier)) - wanted) - Math.abs(order.indexOf(styleOfTier(b.tier)) - wanted),
  )[0];
  return round10((band.low + band.high) / 2);
}

/** Used where an area has no hotels of a tier in our bands. */
const CITY_BAND: Record<StayArea["prices"][number]["tier"], { low: number; high: number }> = {
  Budget: { low: 900, high: 2800 },
  "Mid-range": { low: 3000, high: 7000 },
  Luxury: { low: 8000, high: 16000 },
};
/** Where each hotel class usually sits: its price tier, and how far up it (0 to 1). */
const CLASS_BAND: Record<HotelClass, [StayArea["prices"][number]["tier"], number]> = {
  2: ["Budget", 0.5],
  3: ["Mid-range", 0.25],
  4: ["Mid-range", 0.8],
  5: ["Luxury", 0.25],
};

/** Typical nightly room rate for a hotel class in an area. An estimate, never a live price. */
export function classRate(area: StayArea, stars: HotelClass): number {
  const [tier, at] = CLASS_BAND[stars];
  const { low, high } = area.prices.find((p) => p.tier === tier) ?? CITY_BAND[tier];
  return round10(low + (high - low) * at);
}

/** One night at this hotel by our estimate, or null when its class isn't known. */
export const hotelRate = (hotel: { coordinates: Coordinates }, stars: HotelClass | null) => (stars ? classRate(nearestArea(hotel.coordinates), stars) : null);

function styleOfTier(tier: StayArea["prices"][number]["tier"]): BudgetStyle {
  return tier === "Budget" ? "budget" : tier === "Luxury" ? "premium" : "moderate";
}

/** Sensible starting settings for a trip. */
export function defaultSettings(params: {
  itinerary: Itinerary;
  stayAt?: Coordinates | null;
}): BudgetSettings {
  const prefs = params.itinerary.preferences;
  const days = params.itinerary.days.length;
  const tier = prefs.budgetTier;
  const style: BudgetStyle = tier ? STYLE_FROM_PROFILE[tier] : styleForAmount(prefs.budget?.amount ?? null, days, GROUP_SIZE[prefs.group]);
  return {
    people: GROUP_SIZE[prefs.group],
    style,
    ride: "smart",
    nights: Math.max(0, days - 1),
    stayBooked: false,
    areaId: nearestArea(params.stayAt).id,
    budget: prefs.budget?.amount ?? null,
  };
}

/** Style that a stated total budget most likely means. */
export function styleForAmount(amount: number | null, days: number, people: number): BudgetStyle {
  if (!amount) return "moderate";
  const perPersonDay = amount / Math.max(1, days) / Math.max(1, people);
  if (perPersonDay < 1800) return "budget";
  if (perPersonDay > 5000) return "premium";
  return "moderate";
}

/** Group cost of one ride of `km`, by mode, from the typical fare ranges. */
export function rideCost(km: number, ride: RideMode, people: number): number {
  const ranges = fareRanges(km);
  const pick = (prefix: string) => ranges.find((r) => r.mode.startsWith(prefix));
  const mid = (r?: { low: number; high: number }) => (r ? (r.low + r.high) / 2 : 0);
  if (ride === "shared") {
    const seat = pick("Shared");
    // Shared e-rickshaws only run short fixed routes; longer hops need an auto.
    if (seat) return round10(mid(seat) * people);
    return round10(mid(pick("Auto")) * Math.ceil(people / SEATS.auto));
  }
  const mode = ride === "cab" ? "cab" : "auto";
  const vehicle = mode === "cab" ? pick("App cab") : pick("Auto");
  return round10(mid(vehicle) * Math.ceil(people / SEATS[mode]));
}

function rideLabel(km: number, ride: Exclude<RideMode, "smart">): string {
  const mode = ride === "shared" && km > 6 ? "auto" : ride;
  return `${RIDE_LABEL[mode]} · ${km.toFixed(1)} km`;
}

/** The full trip budget for these settings. */
export function buildBudgetPlan(params: {
  itinerary: Itinerary;
  placesById: Map<string, Place>;
  settings: BudgetSettings;
  stayAt?: Coordinates | null;
  /** The hotel on the trip. Its class sets the room price; its spot sets the area. */
  hotel?: { name: string; stars: HotelClass | null } | null;
}): BudgetPlan {
  const { itinerary, placesById, settings } = params;
  const people = Math.max(1, settings.people);
  const style = settings.style;
  const walkKm = travellerFrom(itinerary.preferences).maxWalkKm;
  const { hotel } = params;
  const area = hotel && params.stayAt ? nearestArea(params.stayAt) : STAY_AREAS.find((a) => a.id === settings.areaId) ?? nearestArea(params.stayAt);
  const home = params.stayAt ?? area.center;
  const rooms = Math.ceil(people / 2);
  const found = hotel && settings.roomPrice?.hotel === hotel.name ? settings.roomPrice.amount : null;
  const nightly = found ?? (hotel?.stars ? classRate(area, hotel.stars) : nightlyRate(area, style));

  const days: DayCost[] = itinerary.days.map((day) => {
    const lines: CostLine[] = [];
    const stops = day.slots
      .map((s) => ({ slot: s, place: placesById.get(s.placeId) }))
      .filter((x): x is { slot: (typeof day.slots)[number]; place: Place } => Boolean(x.place));

    if (!settings.stayBooked && day.dayNumber <= settings.nights) {
      lines.push({
        category: "stay",
        label: `${rooms} room${rooms > 1 ? "s" : ""} ${hotel ? `at ${hotel.name}` : `in ${area.name.split(" (")[0]}`}`,
        amount: nightly * rooms,
        verified: false,
      });
    }

    // Food stops and tickets, straight from the stops in the plan.
    const mealsCovered = new Set<string>();
    for (const { slot, place } of stops) {
      const known = place.priceRange && place.priceRange !== "unknown";
      if (place.category === "food") {
        const meal = slot.phase && (MEALS as readonly string[]).includes(slot.phase) ? slot.phase : place.mealSlot;
        if (meal) mealsCovered.add(meal);
        // A snack stop (no meal) costs about half a meal.
        const each = (known ? MEAL_BY_PRICE[place.priceRange!] : MEAL_BY_STYLE[style]) ?? MEAL_BY_STYLE[style];
        lines.push({ category: "food", label: place.name, amount: round10((meal ? each : each / 2) * people), verified: Boolean(known) });
      } else if (place.category === "shopping") {
        lines.push({ category: "extras", label: `Shopping at ${place.name}`, amount: SHOPPING_BY_STYLE[style] * people, verified: false });
      } else if (place.category !== "transport") {
        const each = known ? TICKET_BY_PRICE[place.priceRange!] ?? 0 : TICKET_UNKNOWN[place.category] ?? 0;
        if (each > 0 || known) lines.push({ category: "tickets", label: place.name, amount: each * people, verified: Boolean(known) });
      }
    }
    if (stops.length > 0) {
      const missing = MEALS.filter((m) => !mealsCovered.has(m));
      if (missing.length > 0) {
        lines.push({
          category: "food",
          label: `${missing.join(", ")} near your stops`.replace(/^./, (c) => c.toUpperCase()),
          amount: round10(SIDE_MEAL_BY_STYLE[style] * missing.length * people),
          verified: false,
        });
      }
    }

    // Rides: hotel → stops → hotel. Short hops are walked.
    if (stops.length > 0) {
      const points = [home, ...stops.map((s) => s.place.coordinates), home];
      const hours = [8, ...stops.map((s) => (s.slot.phase ? PHASE_REPRESENTATIVE_HOUR[s.slot.phase] : 12)), 21];
      const traveller = { ...travellerFrom(itinerary.preferences, people), maxWalkKm: walkKm };
      const modes = new Map<string, number>();
      let rides = 0;
      let rideKm = 0;
      let rideTotal = 0;
      for (let i = 1; i < points.length; i++) {
        const guessHotel = !params.stayAt && (i === 1 || i === points.length - 1) && !stops[i === 1 ? 0 : stops.length - 1].place.dayTripKm;
        if (settings.ride === "smart") {
          const pick = chooseRide(points[i - 1], points[i], traveller, hours[i]);
          const cost = guessHotel ? rideCost(DEFAULT_HOTEL_HOP_KM, pick.mode === "cab" ? "cab" : "auto", people) : pick.cost;
          if (pick.mode === "walk" && !guessHotel) continue;
          const mode = guessHotel && pick.mode === "walk" ? "auto" : pick.mode;
          modes.set(mode, (modes.get(mode) ?? 0) + 1);
          rides++;
          rideTotal += cost;
          continue;
        }
        const km = guessHotel ? DEFAULT_HOTEL_HOP_KM : roadKm(points[i - 1], points[i]);
        if (km <= walkKm) continue;
        rides++;
        rideKm += km;
        rideTotal += rideCost(km, settings.ride, people);
      }
      if (rides > 0) {
        const label =
          settings.ride === "smart"
            ? `${rides} ride${rides > 1 ? "s" : ""}: ${[...modes].map(([m, n]) => `${n}× ${RIDE_NAME[m as keyof typeof RIDE_NAME].toLowerCase()}`).join(", ")}`
            : `${rides} ride${rides > 1 ? "s" : ""}: ${rideLabel(rideKm / rides, settings.ride)} each`;
        lines.push({ category: "transport", label, amount: rideTotal, verified: false });
      }
    }

    lines.push({ category: "extras", label: "Water, snacks and tips", amount: DAILY_EXTRAS_BY_STYLE[style] * people, verified: false });

    const byCategory = emptyByCategory();
    for (const l of lines) byCategory[l.category] += l.amount;
    return { dayNumber: day.dayNumber, lines, byCategory, total: lines.reduce((s, l) => s + l.amount, 0) };
  });

  // Nights past the last planned day (e.g. a late checkout) go on the last day.
  const extraNights = settings.stayBooked ? 0 : Math.max(0, settings.nights - itinerary.days.length);
  if (extraNights > 0 && days.length > 0) {
    const last = days[days.length - 1];
    const amount = nightly * rooms * extraNights;
    last.lines.unshift({ category: "stay", label: `${extraNights} more night${extraNights > 1 ? "s" : ""}`, amount, verified: false });
    last.byCategory.stay += amount;
    last.total += amount;
  }

  const byCategory = emptyByCategory();
  for (const d of days) for (const c of COST_CATEGORIES) byCategory[c] += d.byCategory[c];
  const total = days.reduce((s, d) => s + d.total, 0);
  return {
    settings: { ...settings, people },
    days,
    total,
    perPerson: Math.round(total / people),
    perDay: Math.round(total / Math.max(1, days.length)),
    byCategory,
    rooms,
    nightly,
    area,
    remaining: settings.budget ? settings.budget - total : null,
  };
}

export interface BudgetLever {
  id: string;
  title: string;
  detail: string;
  saving: number;
  settings: BudgetSettings;
}

/** "What if" changes to the settings, each priced by rebuilding the plan. */
export function budgetLevers(params: {
  itinerary: Itinerary;
  placesById: Map<string, Place>;
  plan: BudgetPlan;
  stayAt?: Coordinates | null;
  hotel?: { name: string; stars: HotelClass | null } | null;
}): BudgetLever[] {
  const { plan } = params;
  const s = plan.settings;
  const priced = (id: string, title: string, detail: string, next: BudgetSettings): BudgetLever => ({
    id,
    title,
    detail,
    settings: next,
    saving: plan.total - buildBudgetPlan({ ...params, settings: next }).total,
  });
  const levers: BudgetLever[] = [];

  if (s.ride === "cab" || s.ride === "auto") {
    levers.push(priced("ride-smart", "Let Yatranama pick each ride", "Metro by stations, walks when short, autos otherwise.", { ...s, ride: "smart" }));
  }
  if (s.ride !== "shared") {
    levers.push(priced("ride-shared", "Ride shared e-rickshaws", "Per-seat fares on short routes; autos for the long hops.", { ...s, ride: "shared" }));
  }
  if (s.ride === "cab") levers.push(priced("ride-auto", "Take autos instead of cabs", "Agree the fare before you sit.", { ...s, ride: "auto" }));
  if (s.style !== "budget") {
    const down: BudgetStyle = s.style === "premium" ? "moderate" : "budget";
    levers.push(priced(`style-${down}`, `Switch to ${STYLE_LABEL[down]} style`, params.hotel ? "Local eateries and simpler shopping; same stops and hotel." : "Simpler rooms and local eateries; same stops.", { ...s, style: down }));
  }
  if (!s.stayBooked && s.nights > 0) {
    const cheapest = [...STAY_AREAS]
      .filter((a) => a.id !== s.areaId)
      .map((a) => ({ a, rate: nightlyRate(a, s.style) }))
      .sort((x, y) => x.rate - y.rate)[0];
    if (!params.hotel && cheapest && cheapest.rate < plan.nightly) {
      levers.push(
        priced(`area-${cheapest.a.id}`, `Stay in ${cheapest.a.name.split(" (")[0]}`, cheapest.a.goodFor + ".", { ...s, areaId: cheapest.a.id }),
      );
    }
    if (s.people >= 3 && plan.rooms > 1) {
      levers.push({
        id: "family-room",
        title: "Book one family room",
        detail: "Many Lucknow hotels have 3–4 bed rooms for about 1.5× a double.",
        settings: s,
        saving: Math.round(plan.nightly * (plan.rooms - 1.5)) * s.nights,
      });
    }
  }
  return levers.filter((l) => l.saving > 0).sort((a, b) => b.saving - a.saving);
}

/** Group cost of one stop (food or ticket) at these settings, for swap savings. */
export function stopCost(place: Place, style: BudgetStyle, people: number): number {
  const known = place.priceRange && place.priceRange !== "unknown";
  if (place.category === "food") return ((known ? MEAL_BY_PRICE[place.priceRange!] : MEAL_BY_STYLE[style]) ?? 0) * people;
  if (place.category === "shopping") return SHOPPING_BY_STYLE[style] * people;
  return ((known ? TICKET_BY_PRICE[place.priceRange!] : TICKET_UNKNOWN[place.category]) ?? 0) * people;
}
