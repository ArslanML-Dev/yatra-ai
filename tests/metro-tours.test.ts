import { test } from "node:test";
import assert from "node:assert/strict";
import { allLucknowPlaces } from "@/lib/data/index";
import { beyondTheLine, CHARBAGH_INDEX, fareEstimate, metroTours, WALK_RADIUS_KM } from "@/features/transport/lib/metro-tours";
import { haversineDistanceKm } from "@/lib/geo/distance";

test("fare slabs run from ₹10 to ₹60", () => {
  assert.equal(fareEstimate(1), 10);
  assert.equal(fareEstimate(3), 15);
  assert.equal(fareEstimate(9), 30);
  assert.equal(fareEstimate(20), 60);
});

test("Charbagh is where the railway station is on the line", () => {
  assert.equal(CHARBAGH_INDEX, 9);
});

test("every tour stop is within a walk of its station, and tours skip transport hubs", () => {
  const tours = metroTours(allLucknowPlaces);
  assert.ok(tours.length > 0);
  for (const t of tours) {
    assert.ok(t.stops.length >= 2);
    for (const s of t.stops) {
      assert.notEqual(s.place.category, "transport");
      assert.ok(haversineDistanceKm({ lat: t.station.lat, lng: t.station.lng }, s.place.coordinates) <= WALK_RADIUS_KM);
    }
    assert.ok(t.minutes > 0 && t.walkKm > 0);
  }
  assert.ok(tours.some((t) => t.station.name === "Hazratganj"));
});

test("old-city monuments are listed as beyond the line, nearest first", () => {
  const beyond = beyondTheLine(allLucknowPlaces);
  assert.ok(beyond.some((b) => b.place.name.includes("Bara Imambara")));
  for (let i = 1; i < beyond.length; i++) assert.ok(beyond[i].km >= beyond[i - 1].km);
  assert.ok(beyond.every((b) => b.km > WALK_RADIUS_KM));
});

test("every station gets a guide, with walk and ride places sorted by distance", async () => {
  const { stationGuide } = await import("@/features/transport/lib/metro-tours");
  const { LUCKNOW_METRO_RED_LINE } = await import("@/lib/data/metro-stations.lucknow");
  const guide = stationGuide(allLucknowPlaces);
  assert.equal(guide.length, LUCKNOW_METRO_RED_LINE.length);
  for (const g of guide) {
    assert.ok(g.walk.every((w) => w.km <= WALK_RADIUS_KM));
    assert.ok(g.ride.every((r) => r.km > WALK_RADIUS_KM && r.km <= 6));
    for (let i = 1; i < g.walk.length; i++) assert.ok(g.walk[i].km >= g.walk[i - 1].km);
  }
  assert.ok(guide.filter((g) => g.walk.length + g.ride.length > 0).length >= 15, "most stations have something nearby");
});
