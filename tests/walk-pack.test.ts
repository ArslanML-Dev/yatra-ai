import assert from "node:assert/strict";
import test from "node:test";
import { onMap, piecesFor } from "@/features/walk/pack";

test("a day needs only a few pieces of map, each once", () => {
  const stops = [{ lat: 26.8689, lng: 80.9127 }, { lat: 26.8692, lng: 80.9131 }, { lat: 26.8505, lng: 80.9499 }];
  const pieces = piecesFor(stops);
  assert.equal(new Set(pieces).size, pieces.length);
  assert.ok(pieces.length <= 14 && pieces.some((p) => p.startsWith("14/")), String(pieces.length));
});

test("stops without a checked spot stay off the map", () => {
  assert.equal(onMap([{ name: "A", time: "", note: "" }, { name: "B", time: "", note: "", lat: 1, lng: 2 }]).length, 1);
});
