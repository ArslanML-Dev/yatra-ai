import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { minutesAt, parseRoute, partOfDay, sameCity, suggest, trainTrack, trainsBetween, whereOnLine, type BoardRow, type Station } from "@/features/transport/trains/journey";
import { clock, delayText, parseCoaches, parseLive } from "@/features/transport/trains/live";
import { currentLeg, parseFlightNo, parsePlanes, ticketNo, type Airport } from "@/features/transport/flights/flight";
import { GET as trains } from "@/app/api/trains/route";
import { GET as flights } from "@/app/api/flights/route";
import { resetApiGuard } from "@/lib/security/api-guard";

const json = (f: string) => JSON.parse(readFileSync(new URL(`../public/${f}`, import.meta.url), "utf8"));
const stations: Station[] = json("rail/stations.json").map(([code, name, lat, lng, n]: [string, string, number, number, number]) => ({ code, name, at: { lat, lng }, trains: n }));
const byCode = new Map(stations.map((s) => [s.code, s]));
const board = (code: string): BoardRow[] => json(`rail/boards/${code[0]}.json`)[code];
const req = (path: string) => new Request(`https://yatra.test${path}`, { headers: { "user-agent": "Mozilla/5.0" } });

test("stations are found by code, by name and by a word inside the name", () => {
  const find = (q: string) => suggest(q, stations, (s) => s.code, (s) => s.name)[0]?.code;
  assert.equal(find("ndls"), "NDLS");
  assert.equal(find("new del"), "NDLS");
  assert.equal(find("lucknow"), "LKO");
  assert.equal(find("prayagraj"), "PRYJ");
  assert.deepEqual(suggest("  ", stations, (s) => s.code, (s) => s.name), []);
});

test("trains between two cities run the right way and cover sister stations", () => {
  const rows = (code: string) => sameCity(byCode.get(code)!, stations).map((station) => ({ station, rows: board(station.code) }));
  const out = trainsBetween(rows("NDLS"), rows("LKO"));
  const back = trainsBetween(rows("LKO"), rows("NDLS"));
  assert.ok(out.some((t) => t.no === "12004") && !back.some((t) => t.no === "12004"));
  assert.ok(back.some((t) => t.no === "12003"));
  assert.ok(new Set(out.map((t) => t.board.code)).size > 1);
  assert.ok(out.every((t) => t.minutes > 0));
  assert.equal(partOfDay(22 * 60 + 10), "night");
});

test("every route opens, moves forward and only names known stations", () => {
  for (const [no] of json("rail/trains.json") as string[][]) {
    const text = json(`rail/routes/${no.slice(0, 3)}.json`)[no] as string;
    const stops = parseRoute(text, byCode);
    assert.equal(stops.length, text.split(",").length, no);
    assert.ok(stops[0].halt && stops[stops.length - 1].halt, no);
  }
});

test("GPS on board finds the station passed, the next stop and people who aren't aboard", () => {
  const stops = parseRoute(json("rail/routes/120.json")["12004"], byCode);
  const track = trainTrack(stops);
  const cnb = stops.findIndex((s) => s.station.code === "CNB");
  const a = stops[cnb - 1].station.at;
  const b = stops[cnb].station.at;
  const middle = whereOnLine(track, stops, { lat: (a.lat + b.lat) / 2, lng: (a.lng + b.lng) / 2 });
  assert.equal(middle.last, cnb - 1);
  assert.equal(middle.nextHalt, cnb);
  assert.ok(middle.offKm < 0.5);
  assert.equal(whereOnLine(track, stops, b).last, cnb);
  assert.ok(whereOnLine(track, stops, { lat: 19.07, lng: 72.87 }).offKm > 500);
  assert.equal(minutesAt(60, 0), null);
  assert.equal(minutesAt(60, 60), 64);
});

test("live train details show only what the source sent", () => {
  const live = parseLive({
    success: true,
    data: {
      trainNumber: "12919", trainName: "Malwa SF Express", isLive: true, status: "running", delayMinutes: 12, lastUpdatedAt: "2026-12-22T10:00:00+05:30",
      currentLocation: { stationCode: "UJN", stationName: "Ujjain" },
      route: [
        { stationCode: "DADN", stationName: "Dr Ambedkar Nagar", isHalt: true, scheduledDeparture: "11:50", actualDeparture: "2026-12-22T11:55:00+05:30", platform: "1", delayDeparture: 5 },
        { stationCode: "UJN", stationName: "Ujjain", isHalt: true, scheduledArrival: "14:00" },
      ],
      exceptions: [{ message: "Diverted via Bhopal" }],
    },
  })!;
  assert.equal(live.delay, 12);
  assert.deepEqual(live.notices, ["Diverted via Bhopal"]);
  assert.deepEqual([live.stops[0].platform, live.stops[0].liveDeparture], ["1", "11:55"]);
  assert.deepEqual([live.stops[1].platform, live.stops[1].liveArrival, live.stops[1].delay], [null, null, null]);
  assert.equal(parseLive({ data: {} }), null);
  assert.equal(parseLive(null), null);
  assert.equal(clock("nonsense"), null);
  assert.equal(delayText(75), "1 h 15 min late");
  assert.deepEqual(parseCoaches({ data: { rake: [{ position: 2, code: "H1", className: "First AC" }, { position: 1, code: "ENG" }] } }).map((c) => c.code), ["ENG", "H1"]);
});

test("the train route says plainly when live details are off, used up or fine", async (t) => {
  resetApiGuard();
  delete process.env.RAILRADAR_API_KEY;
  assert.deepEqual(await (await trains(req("/api/trains?no=12004"))).json(), { state: "off" });
  assert.equal((await trains(req("/api/trains?no=../secrets"))).status, 400);
  process.env.RAILRADAR_API_KEY = "test-key";
  t.after(() => delete process.env.RAILRADAR_API_KEY);
  t.mock.method(globalThis, "fetch", async () => new Response("{}", { status: 429 }));
  assert.deepEqual(await (await trains(req("/api/trains?no=12004"))).json(), { state: "limit" });
});

test("flight numbers are read as people type them", () => {
  assert.equal(parseFlightNo("6e 2052")?.icao, "IGO");
  assert.equal(parseFlightNo("AI-0411")?.number, "411");
  assert.equal(parseFlightNo("IGO2052")?.iata, "6E");
  assert.equal(parseFlightNo("hello"), null);
  assert.equal(parseFlightNo("ZZ 12"), null);
  assert.equal(ticketNo("AIC411"), "AI 411");
});

test("old or incomplete plane positions are never shown as live", async (t) => {
  const now = 1_000_000_000;
  const ac = { flight: "IGO2052 ", lat: 27.5, lon: 79, alt_baro: 31000, gs: 430, track: 120, baro_rate: 0, t: "A20N", seen_pos: 4 };
  const planes = parsePlanes({ ac: [ac, { ...ac, seen_pos: 900 }, { ...ac, lat: undefined }] }, now);
  assert.equal(planes.length, 1);
  assert.equal(planes[0].seenAt, now - 4000);
  const at = (iata: string): Airport => {
    const [, city, name, lat, lng, country] = (json("flights/airports.json") as [string, string, string, number, number, string][]).find((a) => a[0] === iata)!;
    return { iata, city, name, at: { lat, lng }, country };
  };
  const leg = currentLeg([at("DEL"), at("LKO")], planes[0])!;
  assert.equal(leg.to.iata, "LKO");
  assert.ok(leg.leftKm > 100 && leg.leftKm < 300 && leg.minutesLeft! > 10);
  assert.equal(currentLeg([at("BLR"), at("MAA")], planes[0]), null);

  resetApiGuard();
  t.mock.method(globalThis, "fetch", async () => new Response("down", { status: 503 }));
  t.mock.method(console, "error", () => {});
  assert.equal((await flights(req("/api/flights?callsign=IGO2052"))).status, 502);
  assert.equal((await flights(req("/api/flights?callsign=../x"))).status, 400);
  assert.equal((await flights(req("/api/flights"))).status, 400);
});
