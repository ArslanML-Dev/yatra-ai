import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { allLucknowPlaces } from "@/lib/data";
import { dishHref, getDish, getDishes } from "@/lib/data/dishes";
import { pickRows, KIND_LABEL, CITY_GROUPS, type CityData } from "@/features/places/lib/city-list";
import { dishFits, kitchenFits } from "@/features/places/lib/courses";
import { parentOf } from "@/lib/nav/sections";
import { searchSite } from "@/features/search/search-index";
import { generateItinerary } from "@/features/itinerary/engine/generate-itinerary";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const city = JSON.parse(read("public/data/lucknow-places.json")) as CityData;
const dishes = getDishes("lucknow");

test("every dish has its own page on Yatranama, and real kitchens to eat it at", () => {
  assert.equal(new Set(dishes.map((d) => d.slug)).size, dishes.length);
  const byId = new Map(allLucknowPlaces.map((p) => [p.id, p]));
  for (const d of dishes) {
    assert.match(d.slug, /^[a-z-]+$/);
    assert.ok(d.where.length > 0, d.name);
    for (const id of d.where) {
      const p = byId.get(id);
      assert.ok(p, `${d.name}: ${id}`);
      if (!d.veg && p.category === "food") assert.notEqual(p.dietary, "vegetarian", `${d.name} at ${id}`);
    }
    if (d.find) assert.doesNotThrow(() => new RegExp(d.find!, "i"));
  }
  assert.equal(getDish("lucknow", "makhan-malai")?.where[0], "gol-darwaza-makhan-malai");
  assert.deepEqual(getDishes("a city we don't cover yet"), []);
});

test("a dish never opens another company's map", () => {
  for (const file of ["DishWall", "FoodMenu", "CityList", "MenuRow"]) assert.doesNotMatch(read(`features/places/components/${file}.tsx`), /google\.com/);
  assert.equal(searchSite("makhan malai").find((r) => r.kind === "dish")?.href, "/explore/food/makhan-malai");
  assert.equal(parentOf(dishHref(dishes[0])), "/explore/food");
});

test("the city list has known kinds, real coordinates and the nearest first", () => {
  const kinds = new Set(Object.values(CITY_GROUPS).flatMap((g) => g.flatMap((x) => x.kinds)));
  for (const [name, lat, lng, kind] of [...city.eat, ...city.shops]) {
    assert.ok(name && KIND_LABEL[kind] && kinds.has(kind), `${name}: ${kind}`);
    assert.ok(lat > 26.6 && lat < 27.1 && lng > 80.7 && lng < 81.2, name);
  }
  assert.ok(city.eat.length > 500);
  const near = pickRows(city.eat, { from: { lat: 26.8467, lng: 80.9462 } });
  assert.ok(Math.hypot(near[0][1] - 26.8467, near[0][2] - 80.9462) < 0.01);
  assert.ok(pickRows(city.eat, { words: "BIRYANI" }).length > 3);
  assert.equal(pickRows(city.eat, { words: "zzzz" }).length, 0);
});

test("an unverified kitchen is never shown as vegetarian", () => {
  for (const p of allLucknowPlaces.filter((x) => x.category === "food" && kitchenFits(x, "veg"))) assert.equal(p.dietary, "vegetarian");
  assert.ok(dishes.filter((d) => dishFits(d, "veg")).every((d) => d.veg));
});

test("a plan never adds a winter-only sweet by itself", () => {
  const plan = generateItinerary(allLucknowPlaces, { destinationId: "lucknow", days: 3, group: "solo", interests: ["food"], pace: "moderate", budget: null, confidence: "high", unresolvedFields: [] });
  assert.ok(!plan.days.some((d) => d.slots.some((s) => s.placeId === "gol-darwaza-makhan-malai")));
});
