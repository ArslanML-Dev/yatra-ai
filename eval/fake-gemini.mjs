// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

// A local stand-in for Gemini's generateContent endpoint, for the eval.
// It has no language understanding: it reads the day count and budget with
// simple patterns, honours the "named places" line of our prompt, and fills
// days from the place-id enum in the request's schema. So it measures our
// request/validation/fallback pipeline, not plan quality.
import { createServer } from "node:http";

const DAY_WORDS = /(\d+)\s*-?\s*(?:days?|din|दिन)/i;
const ONE_DAY = /\b(?:one day|ek din)\b|एक दिन/i;
const BUDGET = /(?:budget|बजट|₹)\s*(?:of\s*)?₹?\s*(\d[\d,]*)|(\d[\d,]*)\s*(?:rupees|rupaye|रुपये|inr)/i;

function readRequest(prompt) {
  const text = prompt.split("\nREQUEST:\n")[1] ?? "";
  const named = prompt.match(/include all of them: ([^\n]+)/)?.[1]?.split(",").map((s) => s.trim()) ?? [];
  let days = 3;
  const m = text.match(DAY_WORDS);
  if (m) days = Number(m[1]);
  else if (ONE_DAY.test(text)) days = 1;
  else if (/weekend/i.test(text)) days = 2;
  days = Math.min(15, Math.max(1, days));
  const b = text.match(BUDGET);
  const budgetInr = b ? Number((b[1] ?? b[2]).replace(/,/g, "")) : 0;
  return { text, named, days, budgetInr };
}

function plan(prompt, schema) {
  const ids = schema?.properties?.days?.items?.properties?.slots?.items?.properties?.placeId?.enum ?? [];
  const { text, named, days, budgetInr } = readRequest(prompt);
  const queue = [...named, ...ids.filter((id) => !named.includes(id))];
  const times = ["morning", "afternoon", "evening", "afternoon"];
  return {
    understoodAs: `Fake model: ${days}-day trip. ${text.slice(0, 80)}`,
    preferences: {
      days,
      group: "solo",
      interests: ["heritage", "food"],
      pace: "moderate",
      budgetInr,
      dietary: "no-preference",
      walkingTolerance: "moderate",
    },
    days: Array.from({ length: days }, (_, d) => ({
      theme: `Fake day ${d + 1}`,
      slots: queue.splice(0, 4).map((placeId, i) => ({ placeId, timeOfDay: times[i], reason: "Picked by the fake model." })),
    })),
  };
}

/** Starts the fake on a free port; resolves to its base URL and a close(). */
export function startFakeGemini() {
  const server = createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      const body = JSON.parse(raw || "{}");
      const prompt = body.contents?.[0]?.parts?.map((p) => p.text).join("") ?? "";
      const schema = body.generationConfig?.responseFormat?.text?.schema;
      const out = { candidates: [{ content: { parts: [{ text: JSON.stringify(plan(prompt, schema)) }] } }] };
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify(out));
    });
  });
  return new Promise((resolve) =>
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({ baseUrl: `http://127.0.0.1:${port}`, close: () => new Promise((r) => server.close(r)) });
    }),
  );
}
