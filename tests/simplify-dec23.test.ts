import { test } from "node:test";
import assert from "node:assert/strict";
import { asWav, ttsBody } from "@/lib/ai/tts";
import { NARRATOR_CHUNK, splitForSpeech } from "@/features/audio-guide/lib/speech";
import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { doorToDoor } from "@/features/transport/lib/multimodal";
import { rankHotels, wantedClass, type HotelOption } from "@/features/hotels/lib/auto-pick";
import { MAX_TRIPS, upsertTrip } from "@/features/itinerary/trip/trip-catalog";
import { SECTIONS, activePage, parentOf, sectionFor } from "@/lib/nav/sections";
import { bestDayOrder } from "@/features/itinerary/trip/route-order";
import type { Trip } from "@/types/trip";
import type { Place } from "@/types/place";
import type { ItinerarySlot } from "@/types/itinerary";

const AIRPORT = { lat: 26.7606, lng: 80.8893 };
const HAZRATGANJ = { lat: 26.8505, lng: 80.9425 };

test("airport to Hazratganj goes by metro, with one real fare for the whole ride", () => {
  const { cheapest } = doorToDoor(AIRPORT, HAZRATGANJ);
  const metro = cheapest.legs.find((l) => l.mode === "metro")!;
  assert.equal(metro.to, "Hazratganj");
  assert.equal(metro.toward, "Munshipulia");
  assert.equal(metro.cost, 40);
  assert.equal(cheapest.legs.filter((l) => l.mode === "metro").length, 1);
});

test("no metro at night, and a short hop is a walk", () => {
  assert.ok(doorToDoor(AIRPORT, HAZRATGANJ, 23).fastest.legs.every((l) => l.mode !== "metro"));
  assert.deepEqual(doorToDoor(HAZRATGANJ, { lat: 26.8525, lng: 80.9425 }).cheapest.legs.map((l) => l.mode), ["walk"]);
});

test("the hotel pick is near the stops and right for the budget", () => {
  const hotel = (name: string, lat: number): HotelOption => ({ id: name, name, coordinates: { lat, lng: 80.94 } });
  const hotels = [hotel("Taj Mahal Lucknow", 26.85), hotel("Ginger Lucknow", 26.86), hotel("Ginger Airport", 26.76), hotel("Hotel Bandhan", 26.852)];
  const picks = rankHotels(hotels, [{ lat: 26.85, lng: 80.94 }], 3);
  assert.equal(picks[0].hotel.name, "Ginger Lucknow");
  assert.equal(rankHotels(hotels, [{ lat: 26.85, lng: 80.94 }], 5)[0].hotel.name, "Taj Mahal Lucknow");
  assert.equal(picks.length, 3);
  assert.deepEqual(rankHotels(hotels, [], 3), []);
  assert.equal(wantedClass({ days: 2, budget: null, budgetTier: "₹" }), 2);
  assert.equal(wantedClass({ days: 2, budget: { amount: 40000, currency: "INR" } }), 5);
});

test("past trips are kept newest first, updated in place and capped", () => {
  const trip = (id: string, updatedAt: string) => ({ id, updatedAt, itinerary: {}, lockedPlaceIds: [] }) as unknown as Trip;
  let trips = [trip("a", "2026-12-01"), trip("b", "2026-11-01")];
  trips = upsertTrip(trips, trip("b", "2026-12-05"));
  assert.deepEqual(trips.map((t) => t.id), ["b", "a"]);
  for (let i = 0; i < 30; i++) trips = upsertTrip(trips, trip(`n${i}`, `2027-01-${10 + i}`));
  assert.equal(trips.length, MAX_TRIPS);
});

test("every page has a section, a lit tab and a way back", () => {
  assert.equal(SECTIONS.length, 5);
  assert.equal(sectionFor("/place/bara-imambara")?.id, "explore");
  assert.equal(sectionFor("/plan/itinerary")?.id, "trips");
  assert.equal(activePage(sectionFor("/plan/itinerary")!, "/plan/itinerary")?.href, "/trips");
  assert.equal(sectionFor("/privacy"), undefined);
  assert.equal(parentOf("/place/bara-imambara"), "/explore");
  assert.equal(parentOf("/explore/food"), "/explore");
  assert.equal(parentOf("/explore"), "/");
  assert.equal(parentOf("/metro"), "/transport");
  assert.equal(parentOf("/sos"), "/");
});

test("a long day is ordered exactly and fast (Held-Karp)", () => {
  const ids = Array.from({ length: 11 }, (_, i) => `p${i}`);
  const places = new Map(ids.map((id, i) => [id, { id, category: "heritage", coordinates: { lat: 26.8 + i * 0.01, lng: 80.95 } } as Place]));
  const shuffled = ["p0", "p7", "p2", "p9", "p4", "p1", "p10", "p3", "p8", "p5", "p6"];
  const slots = shuffled.map((placeId) => ({ id: placeId, placeId, timeOfDay: "morning", locked: false }) as ItinerarySlot);
  assert.deepEqual(bestDayOrder(slots, places)!.slotIds, ids);
});

test("the narrator is one voice for every language, in both request formats", () => {
  const voiceOf = (lang: string, legacy: boolean) => JSON.stringify((ttsBody("Namaste", lang, legacy) as { generationConfig: object }).generationConfig);
  for (const legacy of [false, true]) assert.equal(voiceOf("Hindi", legacy), voiceOf("Tamil", legacy));
  assert.match(voiceOf("Hindi", false), /Kore/);
  assert.match(voiceOf("Hindi", true), /Kore/);
});

test("narrator audio always reaches the browser as a WAV", () => {
  const wav = asWav(Buffer.from([1, 0, 2, 0]));
  assert.equal(wav.subarray(0, 4).toString("latin1"), "RIFF");
  assert.equal(wav.length, 48);
  assert.equal(asWav(wav), wav);
});

test("narrator passages stay under the route's limit", () => {
  const story = "यह द्वार 1784 में बना था। ".repeat(60);
  const chunks = splitForSpeech(story, NARRATOR_CHUNK);
  assert.ok(chunks.length > 1 && chunks.every((c) => c.length <= NARRATOR_CHUNK && c.length <= 600));
});

test("no two places share a photo, and dish photos are marked as such", async () => {
  const places = await getPlaceProvider("lucknow").getAllPlaces("lucknow");
  const urls = places.flatMap((p) => p.images.map((i) => i.url));
  assert.equal(new Set(urls).size, urls.length);
  for (const p of places) for (const i of p.images) assert.ok(!/illustrative/i.test(i.alt), p.id);
  assert.ok(places.find((p) => p.id === "raheems-nihari")!.images[0].dishOnly);
});
