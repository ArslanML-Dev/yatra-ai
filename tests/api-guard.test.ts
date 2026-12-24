import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { isBrowserEvent } from "@/lib/usage/allowed";
import { placeOf, searchLabel, sectionOf } from "@/lib/usage/events";
import { API_MAX_CALLS_PER_WINDOW, guardApiRequest, resetApiGuard } from "@/lib/security/api-guard";

const BROWSER = "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36";
function req(headers: Record<string, string> = {}, body = "{}"): Request {
  return new Request("https://yatra-ai-five.vercel.app/api/ai/plan", {
    method: "POST",
    body,
    headers: { "user-agent": BROWSER, "content-type": "application/json", "content-length": String(body.length), "sec-fetch-site": "same-origin", "x-real-ip": "1.2.3.4", ...headers },
  });
}

beforeEach(() => resetApiGuard());

test("lets our own page through", async () => {
  assert.equal(await guardApiRequest(req()), null);
});

test("refuses other websites, scripts and empty user agents", async () => {
  assert.equal((await guardApiRequest(req({ "sec-fetch-site": "cross-site" })))?.status, 403);
  assert.equal((await guardApiRequest(req({ origin: "https://evil.example" })))?.status, 403);
  assert.equal((await guardApiRequest(req({ "user-agent": "curl/8.5.0" })))?.status, 403);
  assert.equal((await guardApiRequest(req({ "user-agent": "python-requests/2.32" })))?.status, 403);
  assert.equal((await guardApiRequest(req({ "user-agent": "" })))?.status, 403);
});

test("caps body size and insists on JSON", async () => {
  assert.equal((await guardApiRequest(req({ "content-length": String(1024 * 1024) })))?.status, 413);
  assert.equal((await guardApiRequest(req({ "content-type": "text/plain" })))?.status, 415);
});

test("rate limits per IP with Retry-After, other IPs unaffected", async () => {
  const t = 1_000_000;
  for (let i = 0; i < API_MAX_CALLS_PER_WINDOW; i++) assert.equal(await guardApiRequest(req(), { now: t + i }), null);
  const blocked = await guardApiRequest(req(), { now: t + 100 });
  assert.equal(blocked?.status, 429);
  assert.ok(Number(blocked?.headers.get("retry-after")) > 0);
  assert.equal(await guardApiRequest(req({ "x-real-ip": "5.6.7.8" }), { now: t + 100 }), null);
  assert.equal(await guardApiRequest(req(), { now: t + 61_000 }), null, "window slides");
});

test("a route with its own allowance is not blocked by the shared one", async () => {
  const t = 1_000_000;
  for (let i = 0; i <= API_MAX_CALLS_PER_WINDOW; i++) await guardApiRequest(req(), { now: t });
  assert.equal((await guardApiRequest(req(), { now: t }))?.status, 429);
  assert.equal(await guardApiRequest(req(), { now: t, own: { scope: "sos-track", max: 90 } }), null);
});

test("usage counts accept only labels from fixed lists", () => {
  assert.ok(isBrowserEvent({ kind: "page", label: "plan" }));
  assert.ok(isBrowserEvent({ kind: "search", label: "bara-imambara" }));
  assert.ok(isBrowserEvent({ kind: "error", label: "api/ai/plan 502" }));
  assert.ok(isBrowserEvent({ kind: "error", label: "api/nearby-essentials 429" }));
  for (const label of ["my home address", "9876543210", "me@example.com", "track", ""]) {
    for (const kind of ["visit", "page", "place", "search", "error"]) assert.equal(isBrowserEvent({ kind, label }), false, `${kind} ${label}`);
  }
  assert.equal(isBrowserEvent({ kind: "ai", label: "asked" }), false, "AI totals come from the server only");
  assert.equal(isBrowserEvent(null), false);
});

test("a map result or a tracking link is never counted by name", () => {
  assert.equal(searchLabel({ id: "local-dr-khan-clinic", kind: "local" }), "somewhere else on the map");
  assert.equal(searchLabel({ id: "/directions?to=26.8,80.9", kind: "city" }), "somewhere else on the map");
  assert.equal(sectionOf("/track/0b1c"), null);
  assert.equal(sectionOf("/admin"), null);
  assert.equal(sectionOf("/"), "home");
  assert.equal(placeOf("/place/bara-imambara"), "bara-imambara");
});
