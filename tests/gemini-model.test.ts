import { test } from "node:test";
import assert from "node:assert/strict";

// config/env reads process.env at import time, so set it before importing.
process.env.GEMINI_API_KEY = "test-key";
process.env.GEMINI_BASE_URL = "http://gemini.invalid";
delete process.env.GEMINI_MODEL;
const { generateJson } = await import("@/lib/ai/gemini");

// The default must answer inside the 15 s request timeout. Measured
// 2026-12-05 with a real key: gemini-3.6-flash took 34-46 s for a one-word
// reply (every call would time out and fall back to rules), while
// gemini-3.1-flash-lite answered in 1.4-1.6 s and planned a valid trip in 2.9 s.
test("Gemini calls use gemini-3.1-flash-lite unless GEMINI_MODEL overrides it", async () => {
  let url = "";
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    url = String(input);
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }] }));
  }) as typeof fetch;

  const result = await generateJson<{ ok: boolean }>({
    prompt: "model check",
    userKey: "model-test",
    schema: { type: "object", properties: { ok: { type: "boolean" } } },
  });

  assert.equal(result.ok, true);
  assert.equal(url, "http://gemini.invalid/models/gemini-3.1-flash-lite:generateContent");
});
