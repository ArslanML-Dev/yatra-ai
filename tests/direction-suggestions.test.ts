import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { firstSpots, hubsNear, sortFound } from "@/features/transport/directions/suggest";

const rail = (JSON.parse(readFileSync("public/rail/stations.json", "utf8")) as [string, string, number, number, number][]).map(([, name, lat, lng, trains]) => ({ name, at: { lat, lng }, trains }));
const airports = (JSON.parse(readFileSync("public/flights/airports.json", "utf8")) as [string, string, string, number, number, string][])
  .filter((a) => a[5] === "IN")
  .map(([, city, , lat, lng]) => ({ name: `${city} airport`, coordinates: { lat, lng } }));

const spot = (name: string, lat: number, lng: number) => ({ name, coordinates: { lat, lng }, detail: "Lucknow" });
const city = [spot("Charbagh railway station", 26.832, 80.919), spot("Lucknow airport", 26.76056, 80.89028), spot("Bara Imambara", 26.8694, 80.9129), spot("Rumi Darwaza", 26.8706, 80.9106), spot("Janeshwar Mishra Park", 26.8389, 80.9872)];
const kochi = { lat: 9.9312, lng: 76.2673 };
const names = (list: { name: string }[]) => list.map((s) => s.name);

test("outside Lucknow, a start is a station or airport nearby, never a place in Lucknow", () => {
  const hubs = hubsNear(kochi, rail, airports);
  const from = firstSpots("from", kochi, city, hubs, []);
  assert.match(names(from).join(), /Ernakulam/);
  assert.match(names(from).join(), /Kochi airport|Cochin airport/);
  assert.ok(from.every((s) => s.detail?.endsWith(" away")));
  assert.ok(!names(from).some((n) => names(city).includes(n)));
  const to = firstSpots("to", kochi, city, hubs, []);
  assert.deepEqual(to.slice(-2).map((s) => [s.name, s.detail]), [["Bara Imambara", "Lucknow"], ["Rumi Darwaza", "Lucknow"]]);
});

test("while nearby stations load, no Lucknow start is offered to someone elsewhere", () => {
  assert.deepEqual(firstSpots("from", kochi, city, [], []), []);
});

test("in Lucknow, a start is the nearest place first, without the point already chosen", () => {
  const from = firstSpots("from", { lat: 26.84, lng: 80.985 }, city, null, [city[2].coordinates]);
  assert.equal(from[0].name, "Janeshwar Mishra Park");
  assert.ok(!names(from).includes("Bara Imambara"));
});

test("without a location, the suggestions say they are in Lucknow", () => {
  assert.ok(firstSpots("from", null, city, null, []).every((s) => s.detail === "Lucknow"));
});

test("a search from elsewhere puts nearby results first", () => {
  const found = [{ name: "a", lat: 26.85, lng: 80.95 }, { name: "b", lat: 10.02, lng: 76.3 }];
  assert.deepEqual(names(sortFound(found, kochi)), ["b", "a"]);
  assert.deepEqual(names(sortFound(found, null)), ["a", "b"]);
});
