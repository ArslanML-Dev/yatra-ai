import { test } from "node:test";
import assert from "node:assert/strict";
import { nowM, previewSpeed, promptDue, voiceQueue } from "@/features/transport/directions/nav-voice";
import { signFor } from "@/features/transport/directions/turn-sign";
import { parseRoute } from "@/features/transport/directions/route";
import { buildTrack, nextStep, slice } from "@/features/transport/directions/track";

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

test("an instruction is never cut off, and stale ones are skipped", async () => {
  const log: string[] = [];
  const talk = voiceQueue<string>(async (line) => {
    log.push(`${line} starts`);
    await wait(20);
    log.push(`${line} ends`);
  });
  talk.say(() => "left");
  talk.say(() => "right");
  let metres = 90;
  talk.say(() => `u-turn in ${metres}`);
  metres = 60;
  assert.ok(talk.busy());
  await wait(80);
  assert.deepEqual(log, ["left starts", "left ends", "u-turn in 60 starts", "u-turn in 60 ends"]);
  assert.ok(!talk.busy());
});

test("a clip that never ends or fails doesn't silence the rest", async () => {
  const log: string[] = [];
  const talk = voiceQueue<string>((line) => {
    log.push(line);
    return line === "stuck" ? new Promise(() => {}) : Promise.reject(new Error("no sound"));
  }, 10);
  for (const line of ["stuck", "broken", "fine"]) {
    talk.say(() => line);
    await wait(25);
  }
  talk.say(() => null);
  assert.deepEqual(log, ["stuck", "broken", "fine"]);
});

test("a turn is called early, again nearby, and just before it; sooner on a fast road", () => {
  const calls = (speed: number, by: "drive" | "walk" = "drive") => {
    let said: number | null = null;
    const at: number[] = [];
    for (let m = 4000; m > 0; m -= 5) if (promptDue(said, m, by, speed)) at.push((said = m));
    return at;
  };
  assert.deepEqual(calls(10), [4000, 2000, 280, 70]);
  assert.deepEqual(calls(25), [4000, 2000, 700, 160]);
  assert.deepEqual(calls(1.4, "walk"), [4000, 25]);
  assert.equal(nowM("drive", null), 56);
});

test("the preview slows for turns and while speaking", () => {
  assert.equal(previewSpeed("drive", 9000, 100, 300, false), 14);
  assert.equal(previewSpeed("drive", 9000, 2000, 300, false), 60);
  assert.equal(previewSpeed("drive", 9000, 2000, 300, true), 21);
  assert.equal(previewSpeed("drive", 9000, 2000, 5, false), 14);
});

const at = (x: number, y: number): [number, number] => [80.95 + x / 99_200, 26.85 + y / 111_195];
const m = (type: string, x: number, y: number, distance: number, extra = {}) => ({ distance, name: "", maneuver: { type, location: at(x, y), ...extra } });
const route = parseRoute({
  code: "Ok",
  routes: [{
    distance: 440,
    duration: 60,
    geometry: { coordinates: [at(0, 0), at(0, 200), at(-20, 220), at(0, 240), at(200, 240)] },
    legs: [{ steps: [
      m("depart", 0, 0, 200),
      m("roundabout", 0, 200, 56, { exit: 3, modifier: "left", bearing_before: 0, bearing_after: 315 }),
      m("exit roundabout", 0, 240, 200, { exit: 3, bearing_before: 45, bearing_after: 90 }),
      m("arrive", 200, 240, 0),
    ] }],
  }],
})!;

test("a roundabout's sign points where you leave it, and stays up until you do", () => {
  const [, ring] = route.steps;
  assert.deepEqual([route.steps.length, ring.turn, ring.insideM, ring.km], [3, 90, 56, 0.26]);
  const sign = signFor(ring);
  assert.deepEqual([sign.head.angle, sign.exit], [90, 3]);
  // Clockwise, the long way round to an exit on the right.
  assert.match(sign.path, /A14 14 0 1 1 46 29/);
  const track = buildTrack(route);
  assert.equal(nextStep(track, 230), 1);
  assert.equal(nextStep(track, 260), 2);
});

test("signs lean the way the road goes; a U-turn swings right, as India drives on the left", () => {
  const sign = (type: string, modifier: string, more = {}) => signFor({ text: "", km: 1, type, modifier, ...more });
  assert.ok(sign("turn", "left").head.x < 20 && sign("turn", "right").head.x > 44);
  assert.equal(sign("turn", "straight").head.angle, 0);
  assert.ok(sign("fork", "slight left").ghost && !sign("turn", "left").ghost);
  assert.ok(sign("continue", "uturn").head.x > 32);
  assert.equal(sign("roundabout", "uturn", { exit: 4, turn: -179 }).head.angle, 150);
  assert.equal(sign("roundabout", "sharp left", { exit: 1, turn: -160 }).head.angle, -150);
});

test("a slice of the route starts and ends where asked", () => {
  const track = buildTrack(route);
  const piece = slice(track, 100, 210);
  assert.equal(piece.length, 3);
  assert.ok(Math.abs(piece[0][1] - at(0, 100)[1]) < 1e-5);
  assert.deepEqual(slice(track, 50, 50), []);
});
