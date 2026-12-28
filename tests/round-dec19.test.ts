import { test } from "node:test";
import assert from "node:assert/strict";
import { phoneticKey, scoreText } from "@/features/search/fuzzy-match";
import { searchSite } from "@/features/search/search-index";
import { buildTrack, locate, nextStep } from "@/features/transport/directions/track";
import { signFor } from "@/features/transport/directions/turn-sign";
import { inDistance } from "@/features/transport/directions/navigation";
import { parseRoute } from "@/features/transport/directions/route";
import { hotelClass } from "@/features/hotels/lib/hotel-class";
import { compareRide, metroFare } from "@/features/transport/lib/metro-fare";
import { nearbyFromSnapshot } from "@/lib/providers/snapshot-essentials-provider";
import { firstOk } from "@/lib/providers/fallback-essentials-provider";
import { tileFor } from "@/lib/geo/tile";
import { foodPlaces } from "@/lib/data/places.lucknow.food";

test("search tolerates common romanised spellings", () => {
  assert.equal(phoneticKey("imambada"), phoneticKey("imambara"));
  assert.equal(phoneticKey("darwaja"), phoneticKey("darwaza"));
  assert.ok(scoreText("hazrat ganj", "Hazratganj market") > 0);
  assert.equal(searchSite("bada imambada")[0]?.title, "Bara Imambara");
  assert.equal(searchSite("rumi darwaja")[0]?.title, "Rumi Darwaza");
  assert.ok(searchSite("swiming pool").some((r) => r.href === "/kids"));
});

const route = parseRoute({
  code: "Ok",
  routes: [
    {
      distance: 600,
      duration: 120,
      geometry: { coordinates: [[80.94, 26.85], [80.942, 26.85], [80.942, 26.852]] },
      legs: [
        {
          steps: [
            { distance: 200, name: "MG Marg", maneuver: { type: "depart", location: [80.94, 26.85] } },
            { distance: 220, name: "Shahnajaf Rd", maneuver: { type: "turn", modifier: "left", location: [80.942, 26.85] } },
            { distance: 0, maneuver: { type: "arrive", location: [80.942, 26.852] } },
          ],
        },
      ],
    },
  ],
})!;

test("navigation follows the route and moves to the next turn", () => {
  assert.deepEqual(route.steps[1].at, [80.942, 26.85]);
  assert.equal(signFor(route.steps[1]).head.angle, -90);
  // Before the turn, the left turn is next; right at it, the arrival is next.
  const track = buildTrack(route);
  assert.equal(nextStep(track, locate(track, { lat: 26.85, lng: 80.9405 }, null).along), 1);
  assert.equal(nextStep(track, locate(track, { lat: 26.85, lng: 80.94199 }, null).along), 2);
  assert.ok(locate(track, { lat: 26.85, lng: 80.941 }, null).offM < 5);
  assert.ok(locate(track, { lat: 26.853, lng: 80.94 }, null).offM > 60);
  assert.equal(inDistance(340), "in 340 m");
});

test("hotel class: OSM stars first, then brand, else unrated", () => {
  assert.deepEqual(hotelClass("Hilton Garden Inn Lucknow", "4"), { stars: 4, basis: "osm" });
  assert.equal(hotelClass("Renaissance Hotel").stars, 5);
  assert.equal(hotelClass("Sapna Clarks Inn").stars, 3);
  assert.equal(hotelClass("OYO Townhouse").stars, 2);
  assert.equal(hotelClass("Hotel Bandhan").stars, null);
});

test("metro compare: fares in the ₹10-₹60 range and an end-to-end ride", () => {
  assert.equal(metroFare(1), 10);
  assert.equal(metroFare(20), 60);
  const r = compareRide(0, 20);
  assert.equal(r.stops, 20);
  assert.ok(r.road.cab[0] > r.metro.fare);
});

test("snapshot: kids places with photos, nearest first", () => {
  const snap = {
    bbox: "26.70,80.78,27.02,81.12",
    cats: { kids: [["n1", "Splash Park", 26.86, 80.95, "", "water_park"], ["n2", "Play Zone", 26.851, 80.946, "", "amusement_arcade"]] },
    photos: { n1: "https://upload.wikimedia.org/x.jpg" },
  } as unknown as Parameters<typeof nearbyFromSnapshot>[0];
  const out = nearbyFromSnapshot(snap, { lat: 26.85, lng: 80.946 }, ["kids"], 10);
  assert.deepEqual(out.map((p) => p.kind), ["amusement_arcade", "water_park"]);
  assert.equal(out[1].photo, "https://upload.wikimedia.org/x.jpg");
});

test("live map data never waits more than its budget", async () => {
  const slow = new Promise<never>(() => {});
  const t0 = Date.now();
  const r = await firstOk([slow as never], 100);
  assert.equal(r.status, "unreachable");
  assert.ok(Date.now() - t0 < 500);
});

test("map thumbnail tile maths", () => {
  const t = tileFor({ lat: 26.85, lng: 80.94 }, 17);
  assert.ok(t.px >= 0 && t.px < 256 && t.py >= 0 && t.py < 256);
});

test("veg audit: nothing that serves meat is tagged vegetarian", () => {
  const meat = /kebab|korma|biryani|nihari|mutton|chicken|curry/i;
  for (const p of foodPlaces) {
    if (p.dietary === "vegetarian") assert.ok(!meat.test(`${p.description} ${(p.knownFor ?? []).join(" ")}`), p.id);
  }
  assert.notEqual(foodPlaces.find((p) => p.id === "tanatan-hazratganj")?.dietary, "vegetarian");
});
