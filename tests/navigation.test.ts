import { test } from "node:test";
import assert from "node:assert/strict";
import { angleBetween, buildTrack, locate, nextStep, pointAt, routeBearing } from "@/features/transport/directions/track";
import { parseRoute, stepText } from "@/features/transport/directions/route";
import { compassHeading } from "@/features/transport/directions/compass";
import { shortestPath, type Graph } from "@/lib/algo/dijkstra";
import { MinHeap } from "@/lib/algo/min-heap";
import { upperBound } from "@/lib/algo/binary-search";

// Metres to degrees around Lucknow.
const at = (x: number, y: number): [number, number] => [80.95 + x / 99_200, 26.85 + y / 111_195];
const point = (x: number, y: number) => ({ lng: at(x, y)[0], lat: at(x, y)[1] });
const step = (km: number, where?: [number, number], type = "turn", modifier = "right") => ({ text: type, km, type, modifier, at: where });

// A divided road: 1 km north, U-turn, 900 m back south 12 m to the side, then a right turn.
const uTurn = {
  line: [at(0, 0), at(0, 500), at(0, 1000), at(12, 1000), at(12, 500), at(12, 100), at(-200, 100)],
  steps: [step(1, at(0, 0), "depart"), step(0.912, at(0, 1000), "continue", "uturn"), step(0.212, at(12, 100)), step(0, at(-200, 100), "arrive")],
};

test("the U-turn stays the next turn, though the turn after it is nearer as the crow flies", () => {
  const track = buildTrack(uTurn);
  const pos = locate(track, point(1, 200), 150);
  assert.ok(Math.abs(pos.along - 200) < 3, `along ${pos.along}`);
  assert.equal(nextStep(track, pos.along), 1);
  assert.ok(Math.abs(track.stepAt[1] - pos.along - 800) < 5);
});

test("the way back is told apart from the way out, metres away", () => {
  const track = buildTrack(uTurn);
  const pos = locate(track, point(5, 600), 1300);
  assert.ok(pos.along > 1300 && pos.along < 1500, `along ${pos.along}`);
  assert.equal(nextStep(track, pos.along), 2);
  assert.ok(angleBetween(routeBearing(track, pos.along), 180) < 2);
});

test("the arrow follows the road at walking pace", () => {
  const track = buildTrack({ line: [at(0, 0), at(0, 100), at(100, 100)], steps: [step(0.1, at(0, 0), "depart"), step(0.1, at(0, 100)), step(0, at(100, 100), "arrive")] });
  let along: number | null = null;
  const headings = [];
  for (let d = 0; d <= 200; d += 1.4) {
    const pos = locate(track, pointAt(track, d), along);
    along = pos.along;
    headings.push(routeBearing(track, pos.along));
  }
  assert.ok(angleBetween(headings[0], 0) < 2);
  assert.ok(angleBetween(headings[headings.length - 1], 90) < 2);
});

test("a traveller who left the last stretch is found anywhere on the route", () => {
  const track = buildTrack({ line: [at(0, 0), at(0, 3000)], steps: [step(3, at(0, 0), "depart"), step(0, at(0, 3000), "arrive")] });
  assert.ok(Math.abs(locate(track, point(3, 2500), 10).along - 2500) < 5);
  assert.ok(Math.abs(locate(track, point(80, 500), 480).offM - 80) < 2);
});

test("instructions read naturally and drop non-decisions", () => {
  const m = (type: string, modifier?: string, exit?: number, name = "") => ({ distance: 100, duration: 10, name, maneuver: { type, modifier, exit } });
  assert.equal(stepText(m("continue", "uturn", undefined, "Shahmina Road")), "Make a U-turn on Shahmina Road");
  assert.equal(stepText(m("roundabout", "straight", 2, "MG Marg")), "At the roundabout, take the second exit onto MG Marg");
  assert.equal(stepText(m("turn", "sharp left")), "Take a sharp left");
  const route = parseRoute({ code: "Ok", routes: [{ distance: 300, duration: 30, geometry: { coordinates: [at(0, 0), at(0, 300)] }, legs: [{ steps: [m("depart"), m("new name", "straight", undefined, "B Road"), m("arrive")] }] }] })!;
  assert.deepEqual(route.steps.map((s) => s.type), ["depart", "arrive"]);
  assert.equal(route.steps[0].km, 0.2);
});

test("compass readings from Android and iOS mean the same thing", () => {
  assert.equal(compassHeading({ alpha: 270, absolute: true }), 90);
  assert.equal(compassHeading({ alpha: 12, webkitCompassHeading: 90 }), 90);
  assert.equal(compassHeading({ alpha: 270, absolute: false }), null);
  assert.equal(compassHeading({ alpha: 0, absolute: true }, 90), 90);
});

test("Dijkstra takes the cheap detour over the direct edge", () => {
  const e = (to: string, cost: number) => ({ to, cost, data: to });
  const graph: Graph<string> = new Map([["a", [e("d", 10), e("b", 2)]], ["b", [e("c", 3)]], ["c", [e("d", 1)]]]);
  const path = shortestPath(graph, "a", "d")!;
  assert.equal(path.cost, 6);
  assert.deepEqual(path.edges.map((x) => x.to), ["b", "c", "d"]);
  assert.equal(shortestPath(graph, "d", "a"), null);
});

test("the heap sorts and binary search finds the next value", () => {
  const heap = new MinHeap<number>((n) => n);
  [5, 1, 4, 1, 3].forEach((n) => heap.push(n));
  assert.deepEqual(Array.from({ length: 5 }, () => heap.pop()), [1, 1, 3, 4, 5]);
  assert.equal(heap.pop(), undefined);
  assert.equal(upperBound([1, 3, 3, 7], 3), 3);
  assert.equal(upperBound([], 3), 0);
});
