import { test } from "node:test";
import assert from "node:assert/strict";
import { allLucknowPlaces } from "@/lib/data";
import { toAgentIntents } from "@/lib/ai/edit-trip";

const run = (calls: { name: string; args: Record<string, unknown> }[]) => toAgentIntents(calls, allLucknowPlaces);

test("maps replace_place to a replace-place intent with names from our data", () => {
  assert.deepEqual(run([{ name: "replace_place", args: { placeId: "tunday-kababi", newPlaceId: "idrees-biryani" } }]), [
    { kind: "replace-place", placeId: "tunday-kababi", placeName: "Tunday Kababi", newPlaceId: "idrees-biryani", newPlaceName: "Idrees Biryani" },
  ]);
});

test("maps set_day_pace and add_place", () => {
  assert.deepEqual(
    run([
      { name: "set_day_pace", args: { day: 1, pace: "relaxed" } },
      { name: "add_place", args: { placeId: "bara-imambara", day: 2, timeOfDay: "morning" } },
    ]),
    [
      { kind: "day-pace", dayNumber: 1, pace: "relaxed" },
      { kind: "add-place", placeId: "bara-imambara", placeName: "Bara Imambara", dayNumber: 2, timeOfDay: "morning" },
    ],
  );
});

test("drops a call with a place id that isn't in the dataset", () => {
  assert.deepEqual(run([{ name: "remove_place", args: { placeId: "taj-mahal" } }]), []);
});

test("drops a call with a value outside the allowed enum", () => {
  assert.deepEqual(run([{ name: "remove_category", args: { category: "nightclubs" } }]), []);
});

test("drops a call with a non-positive or non-integer day", () => {
  assert.deepEqual(
    run([
      { name: "set_day_pace", args: { day: 0, pace: "relaxed" } },
      { name: "move_place", args: { placeId: "bara-imambara", toDay: 1.5 } },
    ]),
    [],
  );
});

test("drops unknown function names", () => {
  assert.deepEqual(run([{ name: "delete_everything", args: {} }]), []);
});

test("keeps at most 3 intents per message", () => {
  const call = { name: "adjust_budget", args: { direction: "reduce" } };
  assert.equal(run([call, call, call, call, call]).length, 3);
});
