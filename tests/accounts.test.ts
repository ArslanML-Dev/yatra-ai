import { afterEach, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { GET as readDevices, POST as account } from "@/app/api/account/route";
import { GET as readProgress, PUT as saveProgress } from "@/app/api/progress/route";
import { GET as readPreferences } from "@/app/api/preferences/route";
import { resetApiGuard } from "@/lib/security/api-guard";
import { deviceLabel, hexToBase32, sessionCookie, sessionToken } from "@/lib/db/sessions";
import { toPostHog } from "@/lib/usage/posthog";

const TOKEN = "ab".repeat(32);
const DEVICE = "11111111-1111-4111-8111-111111111111";
const realFetch = globalThis.fetch;
/** What the database answers, by function name, and what it was asked. */
let answers: Record<string, unknown> = {};
let asked: { fn: string; args: Record<string, unknown> }[] = [];

beforeEach(() => {
  resetApiGuard();
  answers = {};
  asked = [];
  globalThis.fetch = (async (url: string | URL, init?: RequestInit) => {
    const fn = String(url).split("/").pop()!;
    asked.push({ fn, args: JSON.parse(String(init?.body ?? "{}")) });
    if (!(fn in answers)) return new Response("missing", { status: 500 });
    return Response.json(answers[fn]);
  }) as typeof fetch;
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

function req(path: string, method: string, body?: object, cookie = ""): Request {
  const text = body ? JSON.stringify(body) : undefined;
  return new Request(`https://yatra-ai-xi.vercel.app${path}`, {
    method,
    body: text,
    headers: {
      "user-agent": "Mozilla/5.0 (Linux; Android 14) Chrome/140 Mobile Safari/537.36",
      "sec-fetch-site": "same-origin",
      ...(text ? { "content-type": "application/json", "content-length": String(text.length) } : {}),
      ...(cookie ? { cookie } : {}),
    },
  });
}
const signedIn = `__Host-yatra=${TOKEN}`;

test("a login answers with a locked-down cookie and never with the token in the body", async () => {
  answers.session_login = { token: TOKEN };
  const res = await account(req("/api/account", "POST", { action: "login", username: "Asha", password: "right-password" }));
  assert.equal(res.status, 200);
  const cookie = res.headers.get("set-cookie")!;
  for (const part of [`__Host-yatra=${TOKEN}`, "HttpOnly", "Secure", "SameSite=Lax", "Path=/"]) assert.ok(cookie.includes(part), part);
  assert.ok(!(await res.text()).includes(TOKEN));
  assert.equal(asked[0].args.p_label, "Chrome on Android");
});

test("every failed login says the same thing", async () => {
  answers.session_login = { error: "wrong" };
  const tries = [
    { username: "asha", password: "wrong-password" },
    { username: "no such name!", password: "wrong-password" },
    { username: "asha", password: "x" },
  ];
  const texts = await Promise.all(tries.map(async (t) => {
    const res = await account(req("/api/account", "POST", { action: "login", ...t }));
    assert.equal(res.status, 401);
    return res.text();
  }));
  assert.equal(new Set(texts).size, 1);
});

test("two-step accounts are asked for a code", async () => {
  answers.session_login = { error: "code" };
  const res = await account(req("/api/account", "POST", { action: "login", username: "asha", password: "right-password" }));
  assert.equal(((await res.json()) as { needsCode: boolean }).needsCode, true);
  assert.equal(res.headers.get("set-cookie"), null);
});

test("progress needs a live session, and a dead one clears the cookie", async () => {
  assert.equal((await readProgress(req("/api/progress", "GET"))).status, 401);
  assert.equal(asked.length, 0, "no cookie, no database call");
  answers.session_save = false;
  const res = await saveProgress(req("/api/progress", "PUT", { progress: { updatedAt: "x" } }, signedIn));
  assert.equal(res.status, 401);
  assert.match(res.headers.get("set-cookie")!, /Max-Age=0/);
});

test("a renewed token replaces the cookie", async () => {
  const fresh = "cd".repeat(32);
  answers.session_read = { token: fresh, progress: { trip: 1 }, preferences: null };
  const res = await readProgress(req("/api/progress", "GET", undefined, signedIn));
  assert.ok(res.headers.get("set-cookie")!.includes(fresh));
  assert.deepEqual((await res.json()) as object, { progress: { trip: 1 }, preferences: null });
});

test("preferences come from the account when signed in, from the device otherwise", async () => {
  answers.session_read = { token: null, progress: null, preferences: { from: "account" } };
  answers.get_preferences = { from: "device" };
  const ask = async (cookie: string) => {
    const r = req("/api/preferences", "GET", undefined, cookie);
    r.headers.set("x-yatra-device", DEVICE);
    return ((await (await readPreferences(r)).json()) as { profile: { from: string } }).profile.from;
  };
  assert.equal(await ask(signedIn), "account");
  assert.equal(await ask(""), "device");
});

test("a database outage is a 503, not a sign-out", async () => {
  const res = await readDevices(req("/api/account", "GET", undefined, signedIn));
  assert.equal(res.status, 503);
  assert.equal(res.headers.get("set-cookie"), null);
});

test("cookie and label helpers", () => {
  assert.equal(sessionToken(new Request("https://x.test", { headers: { cookie: `a=1; ${signedIn}` } })), TOKEN);
  assert.equal(sessionToken(new Request("https://x.test", { headers: { cookie: "__Host-yatra=<script>" } })), null);
  assert.match(sessionCookie(null), /^__Host-yatra=; /);
  assert.equal(deviceLabel("Mozilla/5.0 (iPhone; CPU iPhone OS 19_0) AppleWebKit Version/19 Safari/604"), "Safari on iPhone");
  assert.equal(hexToBase32(Buffer.from("12345678901234567890").toString("hex")), "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
});

test("PostHog gets fixed labels, the app's name and nothing about SOS", () => {
  const sent = toPostHog([{ kind: "page", label: "plan" }, { kind: "page", label: "sos" }, { kind: "error", label: "api/sos/alert 500" }], DEVICE) as { event: string; properties: Record<string, unknown> }[];
  assert.equal(sent.length, 1);
  assert.equal(sent[0].event, "$pageview");
  assert.equal(sent[0].properties.app, "yatra");
  assert.equal(sent[0].properties.$process_person_profile, false);
});
