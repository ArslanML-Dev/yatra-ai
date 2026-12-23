import { test } from "node:test";
import assert from "node:assert/strict";
import { choiceTags, cityMinutes, labelPoint, metroChoice, metroTrip, rankChoices, roadChoices, roadNames, walkChoice, whyBest } from "@/features/transport/directions/choices";
import { buildDirectionsHref } from "@/lib/geo/directions-url";
import { parseRoutes, type Route } from "@/features/transport/directions/route";

const from = { lat: 26.832, lng: 80.919 };
const to = { lat: 26.8505, lng: 80.9465 };
const step = (name: string, km: number) => ({ text: name, name, km });
const route = (km: number, minutes: number, steps: Route["steps"] = [], estimated = false): Route => ({ km, minutes, steps, estimated, line: [[from.lng, from.lat], [to.lng, to.lat]] });

test("a longer road wins only when it saves enough time", () => {
  const best = (a: Route, b: Route) => rankChoices(roadChoices([a, b], to, 23))[0].km;
  assert.equal(best(route(12, 20), route(8, 23)), 8);
  assert.equal(best(route(9, 14), route(8, 24)), 9);
});

test("the router's clear-road time is stretched at busy hours, but a guess is not", () => {
  assert.equal(cityMinutes(20, 18), 46);
  assert.equal(cityMinutes(20, 2), 24);
  assert.equal(roadChoices([route(5, 20, [], true)], to, 18)[0].route.minutes, 20);
});

test("each road route is named after a road the others don't use", () => {
  assert.deepEqual(roadNames([route(5, 9, [step("Station Road", 3), step("Vidhan Sabha Marg", 1)]), route(6, 9, [step("Station Road", 3), step("Cantt Road", 2)]), route(6, 9)]), ["via Vidhan Sabha Marg", "via Cantt Road", "By road"]);
});

test("tags name the winner, and a tie wins nothing", () => {
  const choices = [...roadChoices([route(4, 10), route(5, 10)], to, 12), walkChoice(route(3.8, 50), to)];
  const tags = choiceTags(choices);
  assert.deepEqual(tags.get("walk"), ["Shortest", "Cheapest"]);
  assert.deepEqual(tags.get("road0"), []);
  assert.equal(choiceTags(choices.slice(0, 1)).get("road0")!.length, 0);
});

test("the reason states what the best route gains over the quickest", () => {
  const ranked = rankChoices(roadChoices([route(12, 20), route(8, 23)], to, 23));
  assert.match(whyBest(ranked)!, /^\d+ min slower than the quickest, but 4\.0 km shorter and about ₹\d+ cheaper\.$/);
  assert.equal(whyBest(ranked.slice(0, 1)), null);
});

test("a metro trip is drawn street, track, street, and navigates to the station first", () => {
  const airport = { lat: 26.7665, lng: 80.8838 };
  const trip = metroTrip(airport, to, 12)!;
  const choice = metroChoice(trip, [route(0.3, 4)], airport, to, 12);
  const ride = choice.parts.find((p) => p.kind === "metro")!;
  assert.ok(ride.line.length > 5);
  assert.ok(ride.line[0][1] < ride.line[ride.line.length - 1][1], "drawn from the airport northwards");
  assert.match(choice.headTo.name!, /metro station$/);
  assert.equal(choice.legs![0].minutes, 4);
  assert.equal(choice.minutes, choice.legs!.reduce((s, l) => s + l.minutes, 0));
  assert.equal(metroTrip(airport, to, 23), null);
});

test("a time bubble sits where the routes part", () => {
  const shared: [number, number][] = Array.from({ length: 11 }, (_, i) => [80.9 + i * 0.001, 26.85]);
  const detour: [number, number][] = shared.map(([lng, lat], i) => [lng, i >= 6 && i <= 8 ? lat + 0.01 : lat]);
  assert.ok(labelPoint(detour, [shared])[1] > 26.859);
});

test("every usable route in a reply is read", () => {
  const r = { distance: 1000, duration: 120, geometry: { coordinates: [[80.9, 26.8], [80.91, 26.8]] }, legs: [{ steps: [] }] };
  assert.equal(parseRoutes({ code: "Ok", routes: [r, { ...r, distance: 1500 }, { ...r, geometry: undefined }] }).length, 2);
  assert.deepEqual(parseRoutes({ code: "NoRoute" }), []);
});

test("two autos and a metro don't beat one ride for a small saving", () => {
  const imambara = { lat: 26.8691, lng: 80.9128 };
  const gomtiNagar = { lat: 26.8497, lng: 81.008 };
  const metro = metroChoice(metroTrip(imambara, gomtiNagar, 12)!, [], imambara, gomtiNagar, 12);
  assert.equal(metro.legs!.length, 3);
  assert.equal(rankChoices([metro, ...roadChoices([route(12.6, 42, [], true)], gomtiNagar, 12)])[0].kind, "road");
});

test("a stop's directions carry both ends by name", () => {
  const q = new URL(buildDirectionsHref(to, from, "driving", "Hazratganj", "Rumi Darwaza"), "https://x.test").searchParams;
  assert.deepEqual([q.get("name"), q.get("fromName")], ["Hazratganj", "Rumi Darwaza"]);
  assert.equal(new URL(buildDirectionsHref(to, undefined, "driving", "Hazratganj", "Rumi Darwaza"), "https://x.test").searchParams.get("fromName"), null);
});
