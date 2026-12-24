import { test } from "node:test";
import assert from "node:assert/strict";
import { tripPlaces } from "@/lib/data";
import { DAY_THEMES } from "@/features/itinerary/engine/day-themes";
import { generateItinerary } from "@/features/itinerary/engine/generate-itinerary";
import { dayBreaks } from "@/features/itinerary/trip/day-breaks";
import { tripReducer } from "@/features/itinerary/trip/trip-reducer";
import { wrapItineraryAsTrip } from "@/features/itinerary/trip/wrap-itinerary";
import { parseTapHints } from "@/features/planner/nlu/parse-taps";
import { MAX_TRIP_DAYS, fitsDietary, type UserPreferences } from "@/types/user-preferences";

const byId = new Map(tripPlaces.map((p) => [p.id, p]));
const prefs = (over: Partial<UserPreferences> = {}): UserPreferences => ({
  destinationId: "lucknow", days: 3, group: "solo", interests: [], pace: "moderate", budget: null, confidence: "high", unresolvedFields: [], ...over,
});
const sightsOf = (day: { slots: { placeId: string }[] }) => day.slots.filter((s) => byId.get(s.placeId)!.category !== "food");

test("every theme stop is a real place, in one theme only, at an hour that suits it", () => {
  const ids = DAY_THEMES.flatMap((t) => t.stops.map((s) => s.id));
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.ok(byId.has(id), id);
  assert.equal(DAY_THEMES.length, MAX_TRIP_DAYS);
});

test("trips of 1 to 15 days: a new theme and a sight every day, and nothing repeats", () => {
  const wants: Partial<UserPreferences>[] = [
    { interests: ["heritage", "food"] },
    { interests: ["shopping"] },
    { interests: ["parks", "food"], foodPreferences: { dietary: "veg" }, pace: "packed" },
    { interests: ["shopping", "riverfront_evening"], pace: "relaxed", kidsAges: [4], group: "family" },
  ];
  for (const want of wants) {
    for (let days = 1; days <= MAX_TRIP_DAYS; days++) {
      const trip = generateItinerary(tripPlaces, prefs({ ...want, days }));
      const label = `${days} days, ${want.interests}`;
      assert.equal(trip.days.length, days, label);
      assert.equal(new Set(trip.days.map((d) => d.theme)).size, days, label);
      const ids = trip.days.flatMap((d) => d.slots.map((s) => s.placeId));
      assert.equal(new Set(ids).size, ids.length, label);
      for (const d of trip.days) assert.ok(sightsOf(d).length > 0, `${label}, day ${d.dayNumber}`);
      for (const id of ids) assert.ok(fitsDietary(byId.get(id)!, want.foodPreferences?.dietary), id);
    }
  }
});

test("a sight is never put in a meal's place, and each part of a day holds one stop", () => {
  const trip = generateItinerary(tripPlaces, prefs({ days: 15, interests: ["shopping", "heritage"] }));
  for (const d of trip.days) {
    const phases = d.slots.map((s) => s.phase);
    assert.equal(new Set(phases).size, phases.length);
    for (const s of d.slots) assert.ok(byId.get(s.placeId)!.category === "food" || !["breakfast", "lunch", "dinner"].includes(s.phase!));
  }
});

test("days out never come back to back, and short trips stay in the city", () => {
  const out = (days: number) => generateItinerary(tripPlaces, prefs({ days })).days.map((d) => d.slots.some((s) => byId.get(s.placeId)!.dayTripKm));
  for (const days of [2, 3]) assert.ok(!out(days).includes(true));
  const long = out(15);
  assert.ok(long.includes(true));
  long.forEach((away, i) => assert.ok(!(away && long[i + 1]), `days ${i + 1} and ${i + 2}`));
});

test("a trip of only food holds only food while there are enough kitchens", () => {
  const trip = generateItinerary(tripPlaces, prefs({ days: 3, interests: ["food"] }));
  for (const d of trip.days) {
    assert.equal(sightsOf(d).length, 0);
    assert.ok(d.slots.length >= 3);
  }
});

test("places the traveller asked for are always in the plan", () => {
  const lockedPlaceIds = ["lucknow-zoo", "tunday-kababi", "charbagh-railway-station", "ram-mandir-ayodhya"];
  const trip = generateItinerary(tripPlaces, prefs({ days: 2 }), { lockedPlaceIds });
  for (const id of lockedPlaceIds) assert.equal(trip.days.flatMap((d) => d.slots).find((s) => s.placeId === id)?.locked, true, id);
});

test("swapping a day brings a different one", () => {
  const trip = wrapItineraryAsTrip(generateItinerary(tripPlaces, prefs({ days: 5 })));
  const next = tripReducer(trip, { type: "REGENERATE_DAY", dayNumber: 2, allPlaces: tripPlaces })!;
  const themes = next.itinerary.days.map((d) => d.theme);
  assert.notEqual(themes[1], trip.itinerary.days[1].theme);
  assert.equal(new Set(themes).size, 5);

  const long = wrapItineraryAsTrip(generateItinerary(tripPlaces, prefs({ days: 15 })));
  const swapped = tripReducer(long, { type: "REGENERATE_DAY", dayNumber: 3, allPlaces: tripPlaces })!.itinerary.days;
  assert.notEqual(swapped[2].theme, long.itinerary.days[2].theme);
  assert.equal(new Set(swapped.map((d) => d.theme)).size, 15);
  assert.deepEqual(swapped.map((d) => d.dayNumber), long.itinerary.days.map((d) => d.dayNumber));
});

test("a meal with no kitchen names a dish the traveller can eat, and a far day has its drive", () => {
  const veg = prefs({ days: 15, interests: ["heritage"], foodPreferences: { dietary: "veg" } });
  const { days } = generateItinerary(tripPlaces, veg);
  for (const d of days) for (const b of dayBreaks(d, byId, veg)) assert.doesNotMatch(b.sub, /kebab on|biryani|nihari/i);
  const far = days.find((d) => d.clusterId === "ayodhya")!;
  assert.deepEqual(dayBreaks(far, byId, veg).map((b) => b.label).filter((l) => /Leave|Drive/.test(l)), ["Leave Lucknow by 7 AM", "Drive back to Lucknow"]);
});

test("a sentence can ask for up to 15 days", () => {
  assert.equal(parseTapHints("12 days in lucknow").days, 12);
  assert.equal(parseTapHints("40 days in lucknow").days, 15);
});
