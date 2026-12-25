// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { ItineraryDay } from "@/types/itinerary";
import type { MealSlot, Place } from "@/types/place";
import { isVegLike, type Dietary, type UserPreferences } from "@/types/user-preferences";
import { LUCKNOW_DISHES } from "@/lib/data/lucknow-dishes";
import { MEAL_PHASES, PHASE_REPRESENTATIVE_HOUR, isMealPhase } from "@/features/itinerary/engine/day-rhythm";

export interface DayBreak {
  /** Clock hour it sits at, between the stops. */
  hour: number;
  label: string;
  sub: string;
}

const FAR_KM = 60;
const MEAL_LABEL: Record<MealSlot, string> = { breakfast: "Breakfast near your stay", lunch: "Lunch near here", dinner: "Dinner near here" };
/** What to look for when no kitchen is planned, by name in LUCKNOW_DISHES. */
const LOOK_FOR: Record<"veg" | "meat", Record<MealSlot, string[]>> = {
  veg: {
    breakfast: ["Khasta kachori with aloo", "Bun makhan with kulhad chai", "Rabri and jalebi"],
    lunch: ["Matar ki chaat", "Basket (tokri) chaat", "Sheermal"],
    dinner: ["Sheermal", "Kulfi faluda", "Shahi tukda", "Basket (tokri) chaat"],
  },
  meat: {
    breakfast: ["Nihari kulcha", "Khasta kachori with aloo", "Bun makhan with kulhad chai"],
    lunch: ["Awadhi biryani", "Matar ki chaat", "Galouti kebab"],
    dinner: ["Kakori kebab", "Galouti kebab", "Awadhi biryani", "Nihari kulcha"],
  },
};

function dishFor(meal: MealSlot, dayNumber: number, diet: Dietary | undefined): string {
  if (diet === "vegan" || diet === "jain") return `ask for a kitchen that cooks ${diet === "jain" ? "Jain" : "vegan"} food`;
  const names = LOOK_FOR[isVegLike(diet) ? "veg" : "meat"][meal];
  const dish = LUCKNOW_DISHES.find((d) => d.name === names[dayNumber % names.length])!;
  return `look for ${dish.name.replace(/^./, (c) => c.toLowerCase())}. ${dish.note}`;
}

/**
 * What a real day holds between its stops: meals with no kitchen planned,
 * a rest after lunch, and the road on a day out of the city.
 */
export function dayBreaks(day: ItineraryDay, byId: Map<string, Place>, prefs: UserPreferences | undefined): DayBreak[] {
  if (day.slots.length === 0 || day.clusterId === "outing") return [];
  const stops = day.slots.flatMap((slot) => {
    const place = byId.get(slot.placeId);
    return place ? [{ slot, place }] : [];
  });
  const hourOf = (s: (typeof stops)[number]) => (s.slot.phase ? PHASE_REPRESENTATIVE_HOUR[s.slot.phase] : 12);
  const away = stops.filter((s) => s.place.dayTripKm);
  const km = Math.max(0, ...away.map((s) => s.place.dayTripKm!));
  const eaten = new Set(stops.filter((s) => s.place.category === "food").map((s) => s.slot.phase ?? s.place.mealSlot));
  const diet = prefs?.foodPreferences?.dietary;
  const smallKids = (prefs?.kidsAges ?? []).some((a) => a < 6);
  const out: DayBreak[] = [];

  if (km > 0) {
    out.push({
      hour: 7,
      label: km > FAR_KM ? "Leave Lucknow by 7 AM" : "Leave after an early tea",
      sub: km > FAR_KM ? `about ${km} km each way, so book one cab for the whole day` : `about ${km} km each way by cab`,
    });
    const last = Math.max(...away.map(hourOf));
    out.push({ hour: km > FAR_KM ? Math.max(last + 0.2, 14) : last + 0.2, label: "Drive back to Lucknow", sub: `about ${km} km` });
  }
  if (stops.length === 1 && stops[0].place.knownFor && stops[0].place.knownFor.length > 1) {
    out.push({ hour: hourOf(stops[0]) + 0.1, label: "While you are there", sub: stops[0].place.knownFor.join(", ") });
  }
  for (const meal of MEAL_PHASES) {
    if (!isMealPhase(meal) || eaten.has(meal) || (km > 0 && meal === "breakfast")) continue;
    if (km > FAR_KM && meal === "lunch") out.push({ hour: PHASE_REPRESENTATIVE_HOUR.lunch, label: "Lunch near here", sub: "eat close to your stops, before the drive back" });
    else out.push({ hour: PHASE_REPRESENTATIVE_HOUR[meal], label: km > 0 && meal === "dinner" ? "Dinner back in the city" : MEAL_LABEL[meal], sub: dishFor(meal, day.dayNumber, diet) });
  }
  // A stop the visitor added at 2 or 3 PM takes the place of the rest.
  const restTaken = day.slots.some((s) => !s.phase && /^[23]:\d{2} PM/.test(s.note ?? ""));
  if (km === 0 && !restTaken && (prefs?.pace !== "packed" || smallKids)) {
    out.push({ hour: 14.25, label: smallKids ? "Nap and rest · 1h" : "Rest · 45 min", sub: "back at your stay or a shady café" });
  }
  return out.sort((a, b) => a.hour - b.hour);
}
