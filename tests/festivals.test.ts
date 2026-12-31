import assert from "node:assert/strict";
import test from "node:test";
import { allLucknowPlaces } from "@/lib/data";
import { CITIES } from "@/lib/bot/cities";
import { FESTIVALS, festivalDates, festivalsSoon } from "@/lib/data/festivals";
import { FOUNDER_FIFTY } from "@/lib/data/founder-fifty";

test("the founder's fifty are fifty different places, each with a source", () => {
  const byId = new Map(allLucknowPlaces.map((p) => [p.id, p]));
  assert.equal(new Set(FOUNDER_FIFTY).size, 50);
  for (const id of FOUNDER_FIFTY) assert.ok(byId.get(id)?.sourceUrl, id);
});

test("every month of 2027 has a festival, in order, with real dates and cities", () => {
  assert.equal(new Set(FESTIVALS.map((f) => f.from.slice(0, 7))).size, 12);
  for (const f of FESTIVALS) {
    assert.ok(Date.parse(f.from) && (!f.to || f.to > f.from), f.name);
    assert.ok(!f.city || CITIES.some((c) => c.id === f.city), f.name);
  }
  assert.deepEqual(FESTIVALS.map((f) => f.from), FESTIVALS.map((f) => f.from).toSorted());
  for (const d of ["2027-05-25", "2027-06-01", "2027-06-08", "2027-06-15"]) assert.equal(new Date(d).getUTCDay(), 2);
});

test("only festivals on now or soon are offered", () => {
  assert.deepEqual(festivalsSoon("2027-10-28", 3).map((f) => f.name), ["Diwali"]);
  assert.ok(festivalsSoon("2027-02-20", 1).some((f) => f.name === "Magh Mela"));
  assert.equal(festivalDates(FESTIVALS.find((f) => f.name === "Taj Mahotsav")!), "18 to 27 February");
});
