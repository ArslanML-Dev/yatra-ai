// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { hotelClass } from "@/features/hotels/lib/hotel-class";
import { mergeHotels } from "@/features/hotels/lib/hotel-list";
import { STAY_AREAS } from "@/features/hotels/lib/areas";
import { classRate } from "@/features/itinerary/trip/budget-plan";

test("a hotel on both lists appears once and keeps its recorded stars", () => {
  const at = { lat: 26.85, lng: 80.97 };
  const merged = mergeHotels(
    [{ id: "o", name: "Hyatt Regency Lucknow", coordinates: at, stars: "5" }, { id: "p", name: "Shiva Guest House", coordinates: at }],
    [{ id: "x", name: "Hyatt Regency", coordinates: { lat: 26.851, lng: 80.97 } }],
  );
  assert.deepEqual(merged.map((h) => [h.id, h.stars]), [["x", "5"], ["p", undefined]]);
});

test("a room chain named after a famous neighbour is not five-star", () => {
  assert.equal(hotelClass("OYO Near Taj Mahal").stars, 2);
  assert.equal(hotelClass("Taj Mahal Lucknow").stars, 5);
  assert.equal(hotelClass("Shri Ram Palace").stars, null);
});

test("the city list has five-star hotels to choose from", () => {
  const { hotels } = JSON.parse(readFileSync(new URL("../public/data/lucknow-hotels.json", import.meta.url), "utf8")) as { hotels: [string, string, number, number, string, string, string][] };
  assert.ok(hotels.filter((h) => hotelClass(h[1], h[6], h[5]).stars === 5).length >= 5);
});

test("in every area a higher class costs more", () => {
  for (const area of STAY_AREAS) {
    const rates = ([2, 3, 4, 5] as const).map((c) => classRate(area, c));
    assert.deepEqual(rates, [...rates].sort((a, b) => a - b), area.id);
    assert.equal(new Set(rates).size, 4, area.id);
  }
});
