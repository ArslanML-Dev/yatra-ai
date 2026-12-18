import { test } from "node:test";
import assert from "node:assert/strict";
import { LUCKNOW_METRO_RED_LINE } from "@/lib/data/metro-stations.lucknow";
import { suggestMetro } from "@/features/transport/lib/metro";

const near = (name: string, dLat = 0.002) => {
  const s = LUCKNOW_METRO_RED_LINE.find((st) => st.name === name)!;
  return { lat: s.lat + dLat, lng: s.lng };
};

test("the Red Line has 21 stations in order from the airport to Munshipulia", () => {
  assert.equal(LUCKNOW_METRO_RED_LINE.length, 21);
  assert.equal(LUCKNOW_METRO_RED_LINE[0].name, "Chaudhary Charan Singh International Airport");
  assert.equal(LUCKNOW_METRO_RED_LINE[20].name, "Munshipulia");
});

test("suggests the metro when both ends are near different stations", () => {
  const s = suggestMetro(near("Charbagh Railway Station"), near("Hazratganj"))!;
  assert.equal(s.from.name, "Charbagh Railway Station");
  assert.equal(s.to.name, "Hazratganj");
  assert.equal(s.stops, 3);
  assert.equal(s.toward, "Munshipulia");
  assert.ok(s.walkToKm > 0.1 && s.walkToKm < 0.4);
});

test("direction follows the line: going south heads toward the airport", () => {
  assert.equal(suggestMetro(near("Hazratganj"), near("Charbagh Railway Station"))!.toward, "Chaudhary Charan Singh International Airport");
});

test("no suggestion when a stop is far from every station", () => {
  const baraImambara = { lat: 26.86917, lng: 80.91278 };
  assert.equal(suggestMetro(baraImambara, near("Hazratganj")), null);
});

test("no suggestion for a single-stop ride (walk or auto instead)", () => {
  assert.equal(suggestMetro(near("Hazratganj"), near("Sachivalaya")), null);
});
