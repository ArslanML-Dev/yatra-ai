import { test } from "node:test";
import assert from "node:assert/strict";

// config/env reads process.env at import time, so set it before importing.
process.env.GEMINI_API_KEY = "test-key";
process.env.GEMINI_BASE_URL = "http://gemini.invalid";
const { generateJson, userKeyFrom } = await import("@/lib/ai/gemini");

let fetchCalls = 0;
globalThis.fetch = (async () => {
  fetchCalls++;
  return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }] }));
}) as typeof fetch;

const ask = (prompt: string, userKey: string) =>
  generateJson<{ ok: boolean }>({ prompt, userKey, schema: { type: "object", properties: { ok: { type: "boolean" } } } });

test("userKeyFrom prefers the platform-set x-real-ip over spoofable x-forwarded-for", () => {
  const req = new Request("http://x/", { headers: { "x-real-ip": "1.1.1.1", "x-forwarded-for": "9.9.9.9" } });
  assert.equal(userKeyFrom(req), "1.1.1.1");
});

test("one user is capped per minute", async () => {
  const results = [];
  for (let i = 0; i < 21; i++) results.push(await ask(`one-user ${i}`, "user-a"));
  assert.equal(results.filter((r) => r.ok).length, 20);
  assert.deepEqual(results[20], { ok: false, reason: "rate-limited" });
});

test("rotating user keys still hits the global ceiling", async () => {
  fetchCalls = 0;
  let limited = 0;
  for (let i = 0; i < 400; i++) if (!(await ask(`rotating ${i}`, `ip-${i}`)).ok) limited++;
  assert.ok(limited > 0, "expected some calls to be rate limited");
  assert.ok(fetchCalls < 400, `fetch reached ${fetchCalls} times`);
});
