import { test } from "node:test";
import assert from "node:assert/strict";
import type { Trip } from "@/types/trip";
import type { UserPreferences } from "@/types/user-preferences";
import type { DayWeather } from "@/lib/weather/open-meteo";
import { allLucknowPlaces } from "@/lib/data";
import { runTripChecks } from "@/features/itinerary/trip/auto-checks";

const byId = new Map(allLucknowPlaces.map((p) => [p.id, p]));
const dry = (date: string): DayWeather => ({ date, rainChance: 5, rainMm: 0 });
const wet = (date: string): DayWeather => ({ date, rainChance: 90, rainMm: 14 });

function makeTrip(days: string[][], extra: Partial<Trip> = {}, prefs: Partial<UserPreferences> = {}): Trip {
  return {
    id: "t", lockedPlaceIds: [], createdAt: "", updatedAt: "", ...extra,
    itinerary: {
      destinationId: "lucknow", generatedAt: "", disclaimer: "",
      preferences: { destinationId: "lucknow", days: days.length, group: "family", interests: [], pace: "moderate", budget: null, confidence: "high", unresolvedFields: [], ...prefs },
      days: days.map((ids, d) => ({
        dayNumber: d + 1, clusterId: "c",
        slots: ids.map((placeId, i) => ({ id: `d${d + 1}-${i}`, placeId, timeOfDay: (["morning", "afternoon", "evening", "night"] as const)[Math.min(i, 3)] })),
      })),
    },
  };
}
const placesOn = (trip: Trip, day: number) => trip.itinerary.days[day - 1].slots.map((s) => s.placeId);
const ofKind = (trip: Trip, kind: string, weather?: DayWeather[]) =>
  runTripChecks({ trip, places: allLucknowPlaces, weather }).filter((p) => p.kind === kind);

// --- Rain ---------------------------------------------------------------
test("rain: an open-air stop on a rainy day moves to a dry day", () => {
  const trip = makeTrip([["bara-imambara", "janeshwar-mishra-park"], ["hazratganj-market"]], { startDate: "2026-12-08" });
  const [p] = ofKind(trip, "rain", [wet("2026-12-08"), dry("2026-12-09")]);
  assert.equal(p.dayNumber, 1);
  assert.ok(placesOn(p.trip!, 2).includes("janeshwar-mishra-park"));
  assert.ok(!placesOn(p.trip!, 1).includes("janeshwar-mishra-park"));
});

test("rain: with no dry day, an open-air stop is swapped for a covered place", () => {
  const trip = makeTrip([["bara-imambara", "janeshwar-mishra-park"], ["hazratganj-market"]], { startDate: "2026-12-08" });
  const [p] = ofKind(trip, "rain", [wet("2026-12-08"), wet("2026-12-09")]);
  const swapped = placesOn(p.trip!, 1)[1];
  assert.equal(byId.get(swapped)?.subcategory, "mall");
});

test("rain: a locked open-air stop stays where the user put it", () => {
  const trip = makeTrip([["bara-imambara", "janeshwar-mishra-park"], ["hazratganj-market"]], { startDate: "2026-12-08" });
  trip.itinerary.days[0].slots[1].locked = true;
  const [p] = ofKind(trip, "rain", [wet("2026-12-08"), dry("2026-12-09")]);
  assert.ok(placesOn(p.trip ?? trip, 1).includes("janeshwar-mishra-park"));
  assert.ok(p.changes.some((c) => /locked/i.test(c)));
});

test("rain: an open-air stop is not moved onto a day it is closed", () => {
  // 2026-12-09 is a Wednesday (3); 2026-12-10 a Thursday.
  const park = byId.get("janeshwar-mishra-park")!;
  const closedWed = { ...park, openingHours: { weekdayText: [], closedDays: [3], status: "official" as const, source: "", sourceUrl: "", checkedOn: "" } };
  const places = allLucknowPlaces.map((x) => (x.id === park.id ? closedWed : x));
  const trip = makeTrip([["bara-imambara", "janeshwar-mishra-park"], ["hazratganj-market"], ["rumi-darwaza", "chhota-imambara"]], { startDate: "2026-12-08" });
  const [p] = runTripChecks({ trip, places, weather: [wet("2026-12-08"), dry("2026-12-09"), dry("2026-12-10")] }).filter((x) => x.kind === "rain");
  assert.ok(!placesOn(p.trip!, 2).includes("janeshwar-mishra-park"));
  assert.ok(placesOn(p.trip!, 3).includes("janeshwar-mishra-park"));
});

test("rain: no start date or no forecast means no rain proposal", () => {
  const trip = makeTrip([["janeshwar-mishra-park"]]);
  assert.deepEqual(ofKind(trip, "rain", [wet("2026-12-08")]), []);
  assert.deepEqual(ofKind({ ...trip, startDate: "2026-12-08" }, "rain"), []);
});

// --- Closures -----------------------------------------------------------
test("closure: an official Monday closure is stated plainly and moved", () => {
  // 2026-12-07 is a Monday.
  const trip = makeTrip([["bara-imambara", "rumi-darwaza"], ["hazratganj-market"]], { startDate: "2026-12-07" });
  const [p] = ofKind(trip, "closure");
  assert.match(p.title, /Bara Imambara is closed on Mondays/);
  assert.ok(placesOn(p.trip!, 2).includes("bara-imambara"));
});

test("closure: a reported (unverified) closure is flagged as not verified and moved", () => {
  // 2026-12-10 is a Thursday.
  const trip = makeTrip([["aminabad-market", "rumi-darwaza"], ["hazratganj-market"]], { startDate: "2026-12-10" });
  const [p] = ofKind(trip, "closure");
  assert.match(p.title, /reportedly closed/i);
  assert.match(p.title, /not verified/i);
  assert.ok(placesOn(p.trip!, 2).includes("aminabad-market"));
});

// --- Meals --------------------------------------------------------------
test("meals: a day without food gets lunch mid-day and dinner at the end", () => {
  const trip = makeTrip([["bara-imambara", "rumi-darwaza", "chhota-imambara"]]);
  const [p] = ofKind(trip, "meal");
  const day = placesOn(p.trip!, 1);
  assert.equal(day.length, 5);
  assert.equal(byId.get(day[1])?.category, "food");
  assert.equal(byId.get(day[4])?.category, "food");
});

test("meals: a veg traveller is never given a non-veg place", () => {
  const nonVeg = allLucknowPlaces.filter((p) => p.dietary === "non-veg").map((p) => p.id);
  const trip = makeTrip([["bara-imambara", "rumi-darwaza"]], {}, { foodPreferences: { dietary: "veg" } });
  const [p] = ofKind(trip, "meal");
  assert.ok(placesOn(p.trip!, 1).every((id) => !nonVeg.includes(id)));
});

test("meals: a day that already has lunch and dinner gets no proposal", () => {
  const trip = makeTrip([["bara-imambara", "tunday-kababi", "rumi-darwaza", "chowk-food-street"]]);
  assert.deepEqual(ofKind(trip, "meal"), []);
});

// --- Pacing -------------------------------------------------------------
test("pacing: a packed day gets a lighter version within 7 stops", () => {
  const packed = ["bara-imambara", "rumi-darwaza", "chhota-imambara", "husainabad-clock-tower", "british-residency", "qaiserbagh", "chattar-manzil", "ambedkar-memorial-park", "janeshwar-mishra-park"];
  const trip = makeTrip([packed, ["hazratganj-market"]]);
  const [p] = ofKind(trip, "pacing");
  assert.equal(p.dayNumber, 1);
  assert.ok(placesOn(p.trip!, 1).length <= 7);
  assert.ok(p.changes.length > 0);
});

// --- Route order --------------------------------------------------------
test("route: a zig-zag day gets a shorter-order proposal labelled approximate", () => {
  // Old Lucknow -> Gomti Nagar -> back to Old Lucknow -> Gomti Nagar.
  const trip = makeTrip([["bara-imambara", "janeshwar-mishra-park", "rumi-darwaza", "ambedkar-memorial-park"]]);
  const [p] = ofKind(trip, "route");
  assert.ok(p, "expected a route proposal");
  assert.match(p.changes.join(" "), /straight-line/);
});
