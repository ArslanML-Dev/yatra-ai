import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

// Runs public/sw.js in a sandbox with in-memory caches and a scripted fetch.
const ORIGIN = "https://yatra.test";
const SOURCE = readFileSync(new URL("../public/sw.js", import.meta.url), "utf8");

type Handler = (event: unknown) => void;
type Req = { url: string; method: string; mode: string };

const keyOf = (r: string | Req) => new URL(typeof r === "string" ? r : r.url, ORIGIN).href;

class FakeCache {
  map = new Map<string, Response>();
  async match(r: string | Req) {
    return this.map.get(keyOf(r))?.clone();
  }
  async put(r: string | Req, res: Response) {
    this.map.set(keyOf(r), res);
  }
  async keys() {
    return [...this.map.keys()].map((url) => ({ url }));
  }
  async delete(r: string | Req) {
    return this.map.delete(keyOf(r));
  }
}

function load(fetchImpl: (url: string) => Promise<Response>) {
  const stores = new Map<string, FakeCache>();
  const handlers: Record<string, Handler> = {};
  const caches = {
    open: async (name: string) => {
      if (!stores.has(name)) stores.set(name, new FakeCache());
      return stores.get(name)!;
    },
    keys: async () => [...stores.keys()],
    delete: async (name: string) => stores.delete(name),
  };
  const self = {
    location: { origin: ORIGIN },
    addEventListener: (type: string, fn: Handler) => (handlers[type] = fn),
    skipWaiting: async () => {},
    clients: { claim: async () => {} },
  };
  const fetch = (r: string | Req) => fetchImpl(keyOf(r));
  vm.runInNewContext(SOURCE, { self, caches, fetch, Response, URL, Promise, setTimeout, clearTimeout });
  const store = (prefix: string) => [...stores.entries()].find(([k]) => k.startsWith(prefix))?.[1];
  return { handlers, store };
}

async function dispatch(handlers: Record<string, Handler>, type: string, request?: Req) {
  let response: Promise<Response> | undefined;
  const waits: Promise<unknown>[] = [];
  handlers[type]({
    request,
    respondWith: (p: Promise<Response>) => (response = p),
    waitUntil: (p: Promise<unknown>) => waits.push(p),
  });
  return { response, settle: () => Promise.all(waits) };
}

const nav = (path: string): Req => ({ url: ORIGIN + path, method: "GET", mode: "navigate" });
const html = (body: string) => new Response(body, { headers: { "content-type": "text/html" } });
const offline = () => Promise.reject(new TypeError("Failed to fetch"));

test("the worker leaves API calls, other sites and non-GET requests alone", async () => {
  const { handlers } = load(offline);
  for (const request of [
    { url: `${ORIGIN}/api/ai/plan`, method: "GET", mode: "cors" },
    { url: "https://api.open-meteo.com/v1/forecast", method: "GET", mode: "cors" },
    { url: `${ORIGIN}/plan/itinerary`, method: "POST", mode: "navigate" },
  ]) {
    const { response } = await dispatch(handlers, "fetch", request);
    assert.equal(response, undefined, request.url);
  }
});

test("install saves the precached pages and the scripts and styles they use", async () => {
  const page = '<link rel="stylesheet" href="/_next/static/css/app.css"><script src="/_next/static/chunks/page-1.js" async></script>';
  const { handlers, store } = load(async (url) =>
    url.includes("/_next/static/") ? new Response("asset") : html(page),
  );
  const { settle } = await dispatch(handlers, "install");
  await settle();
  const pages = await store("yatra-pages")!.keys();
  assert.deepEqual(pages.map((k) => new URL(k.url).pathname).sort(), ["/", "/essentials", "/offline", "/plan/itinerary"]);
  const assets = (await store("yatra-static")!.keys()).map((k) => new URL(k.url).pathname).sort();
  assert.deepEqual(assets, ["/_next/static/chunks/page-1.js", "/_next/static/css/app.css"]);
});

test("offline navigation serves the saved page, else the offline page", async () => {
  let online = true;
  const { handlers, store } = load(async (url) => (online ? html(`page ${new URL(url).pathname}`) : offline()));
  await (await dispatch(handlers, "install")).settle();
  const visit = await dispatch(handlers, "fetch", nav("/place/bara-imambara"));
  await visit.response;
  await visit.settle();
  assert.ok(await store("yatra-pages")!.match("/place/bara-imambara"));

  online = false;
  const again = await dispatch(handlers, "fetch", nav("/place/bara-imambara"));
  assert.equal(await (await again.response)!.text(), "page /place/bara-imambara");
  const unseen = await dispatch(handlers, "fetch", nav("/explore"));
  assert.equal(await (await unseen.response)!.text(), "page /offline");
});

test("a stalled network falls back to the saved page instead of hanging", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    let stall = false;
    const { handlers } = load((url) => (stall ? new Promise<Response>(() => {}) : Promise.resolve(html(`page ${new URL(url).pathname}`))));
    await (await dispatch(handlers, "install")).settle();
    stall = true;
    const { response } = await dispatch(handlers, "fetch", nav("/plan/itinerary"));
    for (let i = 0; i < 10; i++) await Promise.resolve();
    mock.timers.tick(5000);
    assert.equal(await (await response)!.text(), "page /plan/itinerary");
  } finally {
    mock.timers.reset();
  }
});

test("the page cache keeps only the most recent pages", async () => {
  const { handlers, store } = load(async (url) => html(`page ${new URL(url).pathname}`));
  for (let i = 0; i < 80; i++) {
    const visit = await dispatch(handlers, "fetch", nav(`/place/p${i}`));
    await visit.response;
    await visit.settle();
  }
  const pages = await store("yatra-pages")!.keys();
  assert.ok(pages.length <= 50, `kept ${pages.length}`);
  assert.ok(await store("yatra-pages")!.match("/place/p79"));
});
