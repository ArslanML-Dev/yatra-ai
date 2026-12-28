import { afterEach, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { nameLikeness, sameAs } from "@/features/picks/lib/pick";
import { resetApiGuard } from "@/lib/security/api-guard";
import { GET as photo } from "@/app/api/picks/photo/route";
import { GET as mine, POST as picks } from "@/app/api/picks/route";
import { POST as loves } from "@/app/api/loves/route";
import { lovedFirst } from "@/features/places/loves";

const ID = "11111111-1111-4111-8111-111111111111";
const COOKIE = `__Host-yatra=${"ab".repeat(32)}`;
const realFetch = globalThis.fetch;
let answers: Record<string, unknown> = {};
let asked: { fn: string; args: Record<string, unknown> }[] = [];

beforeEach(() => {
  resetApiGuard();
  answers = { picks_list: [] };
  asked = [];
  globalThis.fetch = (async (url: string | URL, init?: RequestInit) => {
    const fn = String(url).split("/").pop()!;
    asked.push({ fn, args: JSON.parse(String(init?.body ?? "{}")) });
    return fn in answers ? Response.json(answers[fn]) : new Response("missing", { status: 500 });
  }) as typeof fetch;
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

function req(path: string, body?: object, cookie = COOKIE): Request {
  const text = body && JSON.stringify(body);
  return new Request(`https://yatra-ai-xi.vercel.app${path}`, {
    method: text ? "POST" : "GET",
    body: text,
    headers: {
      "user-agent": "Mozilla/5.0 Chrome/140 Mobile",
      "sec-fetch-site": "same-origin",
      ...(cookie ? { cookie } : {}),
      ...(text ? { "content-type": "application/json", "content-length": String(text.length) } : {}),
    },
  });
}

test("the same place is spotted by name and distance", () => {
  const at = { lat: 26.86, lng: 80.91 };
  const known = [{ name: "Tunday Kababi", at }, { name: "Prakash Kulfi", at }];
  assert.equal(sameAs("Tundey Kababi", { lat: 26.861, lng: 80.911 }, known)?.name, "Tunday Kababi");
  assert.equal(sameAs("Tunday Kababi", { lat: 26.95, lng: 81.0 }, known), null, "another branch far away is another place");
  assert.equal(sameAs("Rahim ki chai", at, known), null);
  assert.ok(nameLikeness("राम आसरे", "राम आसरे") === 1, "Hindi names compare too");
});

test("signed-out visitors can't add, like or read their own list", async () => {
  assert.equal((await mine(req("/api/picks", undefined, ""))).status, 401);
  assert.equal((await picks(req("/api/picks", { action: "like", id: ID, on: true }, ""))).status, 401);
  assert.equal(asked.length, 0);
});

test("a place Yatranama already has is asked about first, then accepted", async () => {
  answers.picks_add = { id: ID };
  const { getPlaceProvider } = await import("@/lib/providers/provider-registry");
  const [known] = await getPlaceProvider("lucknow").getAllPlaces("lucknow");
  const body = { action: "add", kind: "place", name: known.name, why: "x".repeat(30), area: "", ...known.coordinates, by: "", own: false, photo: "abcd" };
  const first = await picks(req("/api/picks", body));
  assert.equal(first.status, 409);
  assert.equal(((await first.json()) as { same: { href: string } }).same.href, `/place/${known.id}`);
  assert.ok(!asked.some((a) => a.fn === "picks_add"));
  assert.equal((await picks(req("/api/picks", { ...body, sure: true }))).status, 200);
});

test("the database's refusals become plain sentences", async () => {
  answers.picks_like = { error: "own" };
  const res = await picks(req("/api/picks", { action: "like", id: ID, on: true }));
  assert.equal(res.status, 400);
  assert.match(((await res.json()) as { error: string }).error, /others get to judge/);
  assert.equal((await picks(req("/api/picks", { action: "review", id: ID, stars: 9, words: "Very good chai" }))).status, 400);
});

test("a photo still being checked is never cached or shown to others", async () => {
  answers.picks_photo = null;
  assert.equal((await photo(req(`/api/picks/photo?id=${ID}`))).status, 404);
  assert.equal(asked[0].args.p_token, null, "the session is only used when asked for your own");
  answers.picks_photo = Buffer.from([255, 216, 255]).toString("base64");
  const own = await photo(req(`/api/picks/photo?id=${ID}&mine=1`));
  assert.equal(own.headers.get("cache-control"), "private, no-store");
  assert.equal((await photo(req("/api/picks/photo?id=nope"))).status, 400);
});

test("a heart counts only for Yatranama's own places and only when signed in", async () => {
  answers.loves_set = true;
  assert.equal((await loves(req("/api/loves", { places: ["bara-imambara", "not-a-place"], on: true }))).status, 204);
  const sent = asked.filter((a) => a.fn === "loves_set");
  assert.deepEqual(sent.map((a) => a.args.p_places), [["bara-imambara"]]);
  await loves(req("/api/loves", { places: ["bara-imambara"], on: true }, ""));
  assert.equal(asked.filter((a) => a.fn === "loves_set").length, 1);
});

test("most loved places come first and the rest keep their order", () => {
  const ids = lovedFirst([{ id: "a" }, { id: "b" }, { id: "c" }, { id: "d" }], { c: 9, d: 5 }).map((p) => p.id);
  assert.deepEqual(ids, ["c", "d", "a", "b"]);
});
