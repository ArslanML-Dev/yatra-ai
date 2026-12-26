// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { test } from "node:test";
import assert from "node:assert/strict";

process.env.GEMINI_API_KEY = "test-key";
process.env.GEMINI_BASE_URL = "http://gemini.invalid";
process.env.PHOTON_URL = "http://photon.invalid";
process.env.LOCATIONIQ_API_KEY = "test-key";

const { createBreaker } = await import("@/lib/server/breaker");
const { cached, cacheKey, cacheGet, cacheSet } = await import("@/lib/cache/shared-cache");
const { api, speedLabel } = await import("@/lib/server/api");
const { getJson, HttpError } = await import("@/lib/net/get-json");
const { generateJson } = await import("@/lib/ai/gemini");
const { toPostHog } = await import("@/lib/usage/posthog");

/** Every outside call these tests make lands here. */
let calls: string[] = [];
let answer: (url: string, init?: RequestInit) => Response | Promise<Response> = () => new Response("{}");
globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  calls.push(String(input));
  return answer(String(input), init);
}) as typeof fetch;

const ask = (path: string, ip: string, init: RequestInit = {}) =>
  new Request(`http://yatra.test${path}`, { ...init, headers: { "user-agent": "Mozilla/5.0", "x-real-ip": ip, ...(init.headers as Record<string, string>) } });
const post = (path: string, ip: string, body: unknown, headers: Record<string, string> = {}) => {
  const text = JSON.stringify(body);
  return ask(path, ip, { method: "POST", body: text, headers: { "content-type": "application/json", "content-length": String(text.length), ...headers } });
};

test("a breaker opens after repeated failures, then lets one call try again", () => {
  const b = createBreaker(2, 1000);
  b.report(false, 0);
  assert.equal(b.allows(0), true);
  b.report(false, 0);
  assert.equal(b.allows(500), false);
  assert.equal(b.allows(1000), true);
  assert.equal(b.allows(1001), false);
  b.report(true, 1200);
  assert.equal(b.allows(1201), true);
});

test("a hundred people asking at once cause one piece of work, and failures aren't kept", async () => {
  let made = 0;
  const key = cacheKey("t", "crowd");
  const make = async () => ++made;
  assert.deepEqual(new Set(await Promise.all(Array.from({ length: 100 }, () => cached(key, 60, make)))), new Set([1]));
  assert.equal(await cached(key, 60, make), 1);
  const bad = cacheKey("t", "bad");
  await assert.rejects(cached(bad, 60, () => Promise.reject(new Error("no"))));
  assert.equal(await cached(bad, 60, async () => "yes"), "yes");
});

test("Redis is used when it is connected, and skipped once it breaks", async () => {
  process.env.KV_REST_API_URL = "http://redis.invalid";
  process.env.KV_REST_API_TOKEN = "token";
  const store = new Map<string, string>();
  answer = (_url, init) => {
    const [command, key, value] = JSON.parse(String(init?.body)) as string[];
    if (command === "SET") store.set(key, value);
    return Response.json({ result: command === "GET" ? (store.get(key) ?? null) : "OK" });
  };
  await cacheSet(cacheKey("t", "shared"), { a: 1 }, 60);
  // The same entry as another server would find it: in Redis, not in memory.
  store.set(cacheKey("t", "other server"), store.get(cacheKey("t", "shared"))!);
  assert.deepEqual(await cacheGet(cacheKey("t", "other server")), { a: 1 });
  assert.equal(await cacheGet(cacheKey("t", "voice"), true), undefined);

  answer = () => new Response("", { status: 500 });
  calls = [];
  for (let i = 0; i < 6; i++) assert.equal(await cacheGet(cacheKey("t", "missing", i)), undefined);
  assert.equal(calls.length, 3);
  delete process.env.KV_REST_API_URL;
});

test("an API route gets an id and a timing, and a crash becomes a plain 500", async () => {
  const logs: string[] = [];
  const { log, error } = console;
  console.log = console.error = (line: string) => void logs.push(line);
  const good = await api("t", () => Response.json({ ok: true }))(ask("/api/t?q=secret", "9.0.0.1"));
  const bad = await api("t", () => { throw new Error("password=hunter2"); })(ask("/api/t", "9.0.0.1"));
  Object.assign(console, { log, error });
  assert.match(good.headers.get("server-timing") ?? "", /^app;dur=\d+$/);
  assert.equal(bad.status, 500);
  assert.equal((await bad.json()).id, bad.headers.get("x-request-id"));
  assert.equal(logs.length, 2);
  assert.doesNotMatch(logs.join(), /secret|hunter2|9\.0\.0\.1/);
  assert.equal(speedLabel("ai/plan", 801), "ai/plan 1600");
  assert.equal(speedLabel("ai/plan", 99_999), "ai/plan more");
});

test("reading JSON retries a server hiccup, not a refusal, and joins twins", async () => {
  calls = [];
  answer = () => (calls.length < 2 ? new Response("", { status: 503 }) : Response.json({ n: 1 }));
  assert.deepEqual(await Promise.all([getJson("/a"), getJson("/a")]), [{ n: 1 }, { n: 1 }]);
  assert.equal(calls.length, 2);
  calls = [];
  answer = () => new Response("", { status: 429 });
  await assert.rejects(getJson("/b"), (e) => e instanceof HttpError && e.status === 429);
  assert.equal(calls.length, 1);
});

test("map search keeps an answer, and says so when the source is down", async () => {
  const { GET } = await import("@/app/api/search/route");
  calls = [];
  answer = () => Response.json({ features: [{ geometry: { coordinates: [80.95, 26.85] }, properties: { name: "Royal Cafe", osm_key: "amenity", osm_value: "cafe", district: "Hazratganj" } }] });
  const first = await (await GET(ask("/api/search?q=royal%20cafe", "9.0.0.2"))).json();
  const asked = calls.length;
  const second = await (await GET(ask("/api/search?q=royal%20cafe", "9.0.0.3"))).json();
  assert.ok(first.results.length > 0);
  assert.deepEqual(second, first);
  assert.equal(calls.length, asked);
  answer = () => new Response("", { status: 500 });
  assert.equal((await GET(ask("/api/search?q=zebra%20quartz", "9.0.0.4"))).status, 502);
});

test("nearby places: the source gets the nearest 100 m, the traveller gets exact distances", async () => {
  const { GET } = await import("@/app/api/nearby-essentials/route");
  calls = [];
  answer = () => Response.json([{ place_id: "1", lat: "26.8500", lon: "80.9500", name: "KGMU", distance: 1 }]);
  const at = (lat: string) => GET(ask(`/api/nearby-essentials?lat=${lat}&lon=80.95&radiusMeters=2000&categories=hospital`, "9.0.0.5"));
  const [a, b] = [await (await at("26.85912")).json(), await (await at("26.85938")).json()];
  assert.equal(calls.length, 1);
  assert.doesNotMatch(calls[0], /26\.8591/);
  assert.ok(Math.abs(a.results[0].distanceKm - 1.014) < 0.01, String(a.results[0].distanceKm));
  assert.ok(b.results[0].distanceKm > a.results[0].distanceKm);
});

test("counts: only listed labels, only from our own pages", async () => {
  const { POST } = await import("@/app/api/count/route");
  assert.equal((await POST(post("/api/count", "9.0.0.6", { events: [] }, { "sec-fetch-site": "cross-site" }))).status, 403);
  assert.equal((await POST(post("/api/count", "9.0.0.6", { events: "x" }))).status, 400);
  const sent = toPostHog([{ kind: "page", label: "sos" }, { kind: "page", label: "plan" }], "tab") as { properties: { app: string; label: string } }[];
  assert.deepEqual(sent.map((e) => [e.properties.app, e.properties.label]), [["yatra", "plan"]]);
});

test("health says what is up without failing when the database is down", async () => {
  const { GET } = await import("@/app/api/health/route");
  answer = () => new Response("", { status: 500 });
  const res = await GET(ask("/api/health", "9.0.0.7"));
  assert.equal(res.status, 200);
  assert.deepEqual(((b) => [b.ok, b.database])(await res.json()), [true, "down"]);
});

test("while Gemini is down, travellers get the fallback without waiting", async () => {
  const schema = { type: "object" as const, properties: { ok: { type: "boolean" as const } } };
  answer = () => Promise.reject(new TypeError("down"));
  for (let i = 0; i < 5; i++) await generateJson({ prompt: `down ${i}`, userKey: `u${i}`, schema });
  calls = [];
  assert.deepEqual(await generateJson({ prompt: "one more", userKey: "u9", schema }), { ok: false, reason: "network" });
  assert.equal(calls.length, 0);
});

test("exchange rates: kept for everyone, bad entries dropped", async () => {
  const { GET } = await import("@/app/api/rates/route");
  calls = [];
  answer = () => Response.json({ date: "2026-12-24", rates: { USD: 0.011, EUR: "x", bad: 1 } });
  const res = await GET(ask("/api/rates", "9.0.0.8"));
  assert.deepEqual(await res.json(), { date: "2026-12-24", rates: { USD: 0.011 } });
  await GET(ask("/api/rates", "9.0.0.9"));
  assert.equal(calls.length, 1);
});

test("search does things on the spot only when asked by name", async () => {
  const { searchSite } = await import("@/features/search/search-index");
  assert.equal(searchSite("dark mode")[0].id, "action-theme");
  assert.ok(searchSite("park", 40).every((e) => e.kind !== "action"));
  assert.equal(searchSite("sos")[0].id, "sos");
});
