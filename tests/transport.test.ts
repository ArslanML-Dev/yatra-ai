import { test } from "node:test";
import assert from "node:assert/strict";
import { parseOsrmLegs, straightLineLegs } from "@/features/transport/lib/osrm";
import { estimateAutoFare } from "@/features/transport/lib/fare";
import { olaLink, uberAppLink, uberWebLink } from "@/features/transport/lib/ride-links";
import { buildDirectionsHref, parseLatLng } from "@/lib/geo/directions-url";

const a = { lat: 26.86917, lng: 80.91278 };
const b = { lat: 26.860556, lng: 80.915833 };
const c = { lat: 26.8618, lng: 80.9257 };

// --- OSRM -----------------------------------------------------------------
const okBody = { code: "Ok", routes: [{ legs: [{ distance: 2280, duration: 1860 }, { distance: 1550, duration: 1260 }] }] };

test("parseOsrmLegs turns legs into km and minutes", () => {
  assert.deepEqual(parseOsrmLegs(okBody, 2), [
    { km: 2.28, minutes: 31, estimated: false },
    { km: 1.55, minutes: 21, estimated: false },
  ]);
});

test("parseOsrmLegs rejects a non-Ok response or the wrong number of legs", () => {
  assert.equal(parseOsrmLegs({ code: "NoRoute" }, 2), null);
  assert.equal(parseOsrmLegs(okBody, 3), null);
});

test("straightLineLegs gives one estimated leg per hop, slower on foot", () => {
  const walk = straightLineLegs([a, b, c], "walk");
  const drive = straightLineLegs([a, b, c], "drive");
  assert.equal(walk.length, 2);
  assert.ok(walk.every((l) => l.estimated));
  assert.ok(walk[0].minutes > drive[0].minutes);
});

// --- Fare -----------------------------------------------------------------
test("auto fare: base fare covers the first km", () => {
  assert.equal(estimateAutoFare(1), 30);
});

test("auto fare: per-km after the base distance, rounded up to ₹10", () => {
  assert.equal(estimateAutoFare(4), 60);
  assert.equal(estimateAutoFare(4.3), 70);
});

// --- Ride links -------------------------------------------------------------
const drop = { name: "Rumi Darwaza", coordinates: b };
const start = { name: "Hazratganj", coordinates: a };

test("Uber's phone link carries pickup and drop, or the phone's own location", () => {
  const url = new URL(uberAppLink(drop, start));
  assert.equal(url.origin + url.pathname, "https://m.uber.com/ul/");
  assert.equal(url.searchParams.get("action"), "setPickup");
  assert.equal(url.searchParams.get("pickup[latitude]"), String(a.lat));
  assert.equal(url.searchParams.get("dropoff[latitude]"), String(b.lat));
  assert.equal(url.searchParams.get("dropoff[nickname]"), "Rumi Darwaza");
  assert.equal(new URL(uberAppLink(drop)).searchParams.get("pickup"), "my_location");
});

test("Uber's computer link carries both ends as JSON", () => {
  const url = new URL(uberWebLink(drop, start));
  assert.equal(url.origin + url.pathname, "https://m.uber.com/looking");
  assert.equal(JSON.parse(url.searchParams.get("pickup")!).latitude, a.lat);
  assert.equal(JSON.parse(url.searchParams.get("drop[0]")!).longitude, b.lng);
  assert.equal(new URL(uberWebLink(drop)).searchParams.get("pickup"), null);
});

test("Ola link uses the documented web deep link with pickup and drop", () => {
  const url = new URL(olaLink(drop, start));
  assert.equal(url.origin, "https://book.olacabs.com");
  assert.equal(url.searchParams.get("drop_lat"), String(b.lat));
  assert.equal(url.searchParams.get("lat"), String(a.lat));
  assert.equal(url.searchParams.get("drop_name"), "Rumi Darwaza");
  assert.equal(url.searchParams.get("dsw"), "yes");
});

test("directions open Yatranama's own map, on foot when asked", () => {
  const url = new URL(buildDirectionsHref(b, a, "walking", "Rumi"), "https://x.test");
  assert.equal(url.pathname, "/directions");
  assert.equal(url.searchParams.get("mode"), "walk");
  assert.deepEqual(parseLatLng(url.searchParams.get("to")), { lat: Number(b.lat.toFixed(5)), lng: Number(b.lng.toFixed(5)) });
  assert.equal(new URL(buildDirectionsHref(b), "https://x.test").searchParams.get("mode"), null);
  assert.equal(parseLatLng("999,1"), null);
});
