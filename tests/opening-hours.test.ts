import { test } from "node:test";
import assert from "node:assert/strict";
import { tripPlaces } from "@/lib/data";
import { OPENING_HOURS } from "@/lib/data/opening-hours.lucknow";
import { clock, hoursText, indiaNow, openFor, statusNow } from "@/lib/places/hours";
import { factAnswer } from "@/lib/ai/place-fact-answer";
import { planOuting } from "@/features/itinerary/engine/plan-outing";
import { openDuring, type RhythmPhase } from "@/features/itinerary/engine/day-rhythm";

const byId = new Map(tripPlaces.map((p) => [p.id, p]));
const PHASES: RhythmPhase[] = ["breakfast", "morning", "lunch", "afternoon", "leisure", "evening", "dinner"];

test("every set of hours belongs to a place, names its source and makes sense", () => {
  for (const [id, h] of Object.entries(OPENING_HOURS)) {
    assert.ok(byId.has(id), id);
    assert.match(h.sourceUrl, /^https:\/\//, id);
    assert.match(h.checkedOn, /^\d{4}-\d{2}-\d{2}$/, id);
    assert.ok(h.source && h.weekdayText[0], id);
    let last = 0;
    for (const [from, to] of h.windows ?? []) {
      assert.ok(from >= last && from < to && to <= 24, id);
      last = to;
    }
    // A closing day is stated as fact only when an official page gives it.
    if (h.closedDays) assert.equal(h.status, "official", id);
    for (const d of [...(h.closedDays ?? []), ...(h.reportedClosedDays ?? [])]) assert.ok(d >= 0 && d <= 6, id);
  }
});

test("a place with hours can really be planned: some part of the day fits a visit", () => {
  for (const p of tripPlaces) assert.ok(PHASES.some((ph) => openDuring(p, ph)), p.id);
});

test("a kitchen set down for a meal is open at that meal", () => {
  for (const p of tripPlaces) if (p.mealSlot) assert.ok(openDuring(p, p.mealSlot), p.id);
});

test("hours read like a person wrote them", () => {
  assert.equal(clock(17.5), "5:30 PM");
  assert.equal(clock(0), "12 AM");
  assert.equal(clock(12), "12 PM");
  assert.equal(hoursText({ windows: [[9, 17]], closedDays: [1] }), "9 AM to 5 PM. Closed Mondays");
  assert.equal(hoursText({ windows: [[12, 15], [18, 20]] }), "12 PM to 3 PM, then 6 PM to 8 PM");
});

test("the whole visit must fit, midday breaks and closing days count, unknown hours pass", () => {
  const bara = byId.get("bara-imambara")!;
  assert.equal(openFor(bara, 14.5, 150), true);
  assert.equal(openFor(bara, 15, 150), false);
  assert.equal(openFor(bara, 10, 150, 1), false);
  const idrees = byId.get("idrees-biryani")!;
  assert.equal(openFor(idrees, 14.5, 60), false);
  assert.equal(openFor({ openingHours: undefined }, 3, 60, 1), true);
});

test("open or shut now, by the clock in India", () => {
  assert.deepEqual(indiaNow(new Date("2026-12-27T20:00:00Z")), { weekday: 1, hour: 1.5 });
  const bara = byId.get("bara-imambara")!;
  assert.deepEqual(statusNow(bara, { weekday: 2, hour: 10 }), { open: true, text: "Open now, until 5 PM" });
  assert.equal(statusNow(bara, { weekday: 1, hour: 10 })!.text, "Closed today");
  assert.equal(statusNow(bara, { weekday: 2, hour: 8 })!.text, "Closed now, opens at 9 AM");
  assert.equal(statusNow(byId.get("qaiserbagh")!, { weekday: 2, hour: 10 }), null);
});

test("an outing never goes somewhere shut that day", () => {
  const city = tripPlaces.filter((p) => !p.dayTripKm);
  for (let weekday = 0; weekday < 7; weekday++) {
    for (const startHour of [8, 11, 15, 18]) {
      const trip = planOuting(city, { minutes: 480, startHour, weekday, focus: "both", moods: [] });
      for (const s of trip.days[0].slots) {
        const h = byId.get(s.placeId)!.openingHours;
        assert.ok(!h?.closedDays?.includes(weekday) && !h?.reportedClosedDays?.includes(weekday), `${s.placeId} on day ${weekday}`);
      }
    }
  }
});

test("asked about timings, the app gives the source or says it doesn't know", () => {
  assert.match(factAnswer(byId.get("bara-imambara")!, "when does it open?").answer, /9 AM to 5 PM\. Closed Mondays.*Incredible India/);
  assert.match(factAnswer(byId.get("qaiserbagh")!, "opening hours?").answer, /couldn't confirm/);
});
