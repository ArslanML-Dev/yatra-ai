import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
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

test("lets our own page through", () => {
  assert.equal(guardApiRequest(req()), null);
});

test("refuses other websites, scripts and empty user agents", () => {
  assert.equal(guardApiRequest(req({ "sec-fetch-site": "cross-site" }))?.status, 403);
  assert.equal(guardApiRequest(req({ origin: "https://evil.example" }))?.status, 403);
  assert.equal(guardApiRequest(req({ "user-agent": "curl/8.5.0" }))?.status, 403);
  assert.equal(guardApiRequest(req({ "user-agent": "python-requests/2.32" }))?.status, 403);
  assert.equal(guardApiRequest(req({ "user-agent": "" }))?.status, 403);
});

test("caps body size and insists on JSON", () => {
  assert.equal(guardApiRequest(req({ "content-length": String(1024 * 1024) }))?.status, 413);
  assert.equal(guardApiRequest(req({ "content-type": "text/plain" }))?.status, 415);
});

test("rate limits per IP with Retry-After, other IPs unaffected", () => {
  const t = 1_000_000;
  for (let i = 0; i < API_MAX_CALLS_PER_WINDOW; i++) assert.equal(guardApiRequest(req(), { now: t + i }), null);
  const blocked = guardApiRequest(req(), { now: t + 100 });
  assert.equal(blocked?.status, 429);
  assert.ok(Number(blocked?.headers.get("retry-after")) > 0);
  assert.equal(guardApiRequest(req({ "x-real-ip": "5.6.7.8" }), { now: t + 100 }), null);
  assert.equal(guardApiRequest(req(), { now: t + 61_000 }), null, "window slides");
});
