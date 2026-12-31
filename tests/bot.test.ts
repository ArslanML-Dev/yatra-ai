import assert from "node:assert/strict";
import test from "node:test";
import { citiesIn } from "@/lib/bot/cities";
import { strict } from "@/lib/bot/model";
import { tripPdf } from "@/lib/bot/pdf";
import { levelFor, planFromSentence, readable, tidyDays, wantsSurprise } from "@/lib/bot/plan";
import { SAY, type BotTrip } from "@/lib/bot/trip";

test("cities are found in any spelling, in the order they are named", () => {
  assert.deepEqual(citiesIn("3d Agra → 2d Jaipur → 1d Delhi").map((c) => c.id), ["agra", "jaipur", "delhi"]);
  assert.deepEqual(citiesIn("kashi then BANGALORE").map((c) => c.id), ["varanasi", "bengaluru"]);
  assert.deepEqual(citiesIn("दो दिन लखनऊ में").map((c) => c.id), ["lucknow"]);
  assert.deepEqual(citiesIn("a goalless match, purity"), []);
});

test("how sure a plan sounds depends on the least known city", () => {
  const [lko, agra] = citiesIn("lucknow agra");
  const places = Array.from({ length: 20 }, () => ({ city: "Lucknow" }));
  assert.equal(levelFor([lko], places), "full");
  assert.equal(levelFor([lko], places.slice(0, 19)), "mixed");
  assert.equal(levelFor([lko], places.slice(0, 4)), "new");
  assert.equal(levelFor([lko, agra], places), "new");
});

test("a sentence that means nothing is asked about once, then refused", async () => {
  assert.equal(readable("asdkjh"), false);
  assert.equal(readable("2 din Agra"), true);
  assert.deepEqual(await planFromSentence("??", { userKey: "t" }), { kind: "clarify", text: SAY.clarify });
  assert.deepEqual(await planFromSentence("??", { userKey: "t", again: true }), { kind: "again", text: SAY.again });
  assert.ok(wantsSurprise("Surprise me"));
});

test("without any AI, Lucknow still gets a trip and other cities get a plain message", async () => {
  const net = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error("offline"); };
  try {
    const here = await planFromSentence("2 days in Lucknow with family, food", { userKey: "t" });
    assert.equal(here.kind, "trip");
    if (here.kind === "trip") {
      assert.equal(here.trip.days.length, 2);
      assert.match(here.trip.season, /locally/);
      for (const d of here.trip.days) assert.deepEqual(d.stops.map((s) => s.time), d.stops.map((s) => s.time).toSorted());
    }
    assert.deepEqual(await planFromSentence("2 days in Agra please", { userKey: "t" }), { kind: "down", text: SAY.down });
  } finally {
    globalThis.fetch = net;
  }
});

test("known places keep their own name, link and hours, whatever the model says", () => {
  const known = [
    { id: "a", name: "Bara Imambara", city: "Lucknow", kind: "heritage", href: "/place/a", price: "₹", lat: 26.869, lng: 80.913, hours: { weekdayText: ["6 AM to 5 PM"], windows: [[6, 17]] as [number, number][] } },
    { id: "b", name: "Chowk", city: "Lucknow", kind: "shopping", href: "/place/b", price: "", lat: 26.866, lng: 80.905 },
  ];
  const stop = (time: string, placeId: string, name = "x", travelMin = 500) => ({ time, placeId, name, why: "w", costInr: -5, travelMin, tip: "" });
  const [day] = tidyDays([{ city: "Lucknow", theme: "t", stops: [stop("05:00", "a"), stop("08:00", "b"), stop("18:00", "a"), stop("bad", "", "No time"), stop("19:00", "", "Made up")] }], known, "full");
  assert.deepEqual(day.stops.map((s) => [s.time, s.name, s.href]), [["06:00", "Bara Imambara", "/place/a"], ["08:00", "Chowk", "/place/b"], ["19:00", "Made up", undefined]]);
  assert.ok(day.stops[1].travelMin <= 10);
  assert.equal(day.stops[0].cost, 0);
});

test("a stop waits for the doors to open again, and is left out once they shut for the day", () => {
  const known = [{ id: "a", name: "Temple", city: "Lucknow", kind: "heritage", href: "/place/a", price: "", lat: 26.8, lng: 80.9, hours: { weekdayText: [], windows: [[6, 12], [16, 21]] as [number, number][] } }];
  const at = (time: string) => tidyDays([{ city: "Lucknow", theme: "t", stops: [{ time, placeId: "a", name: "x", why: "", costInr: 0, travelMin: 0, tip: "" }] }], known, "full")[0]?.stops[0].time;
  assert.deepEqual(["11:00", "11:45", "20:45"].map(at), ["11:00", "16:00", undefined]);
});

test("the PDF is a real one, and says no to scripts it can't draw", () => {
  const trip: BotTrip = { title: "Two days (Agra)", mode: "india", level: "new", cities: ["Agra"], total: 900, tips: ["Carry cash…"], season: "", days: [{ day: 1, city: "Agra", theme: "Marble", stops: Array.from({ length: 40 }, (_, i) => ({ time: "10:00", name: `Stop ${i}`, why: "Because it is lovely – really", cost: 50, travelMin: 5, tip: "" })) }] };
  const pdf = Buffer.from(tripPdf(trip)!).toString("latin1");
  assert.ok(pdf.startsWith("%PDF-1.4") && pdf.endsWith("%%EOF"));
  assert.match(pdf, /Two days \\\(Agra\\\)/);
  const table = Number(/startxref\n(\d+)/.exec(pdf)![1]);
  assert.equal(pdf.slice(table, table + 4), "xref");
  assert.ok(Number(/\/Count (\d+)/.exec(pdf)![1]) > 1);
  assert.equal(tripPdf({ ...trip, title: "आगरा" }), null);
});

test("Groq's strict schema lists every field", () => {
  assert.deepEqual(strict({ type: "object", properties: { a: { type: "array", items: { type: "object", properties: { b: { type: "string" } } } } } }), {
    type: "object", required: ["a"], additionalProperties: false,
    properties: { a: { type: "array", items: { type: "object", required: ["b"], additionalProperties: false, properties: { b: { type: "string" } } } } },
  });
});
