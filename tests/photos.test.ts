import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { LUCKNOW_DISHES } from "@/lib/data/lucknow-dishes";
import { ECHOES } from "@/lib/data/lucknow-echoes";

const PHOTO_RATIOS = JSON.parse(readFileSync(new URL("../lib/data/photo-ratios.json", import.meta.url), "utf8"));
const onDisk = (url: string) => existsSync(new URL(`../public${url}`, import.meta.url));
const places = await getPlaceProvider("lucknow").getTripPlaces("lucknow");

test("every place and dish photo is stored with the site, so no other server can refuse it", () => {
  for (const p of places) for (const i of p.images) assert.ok(onDisk(i.url), `${p.id}: ${i.url}`);
  for (const d of LUCKNOW_DISHES) assert.ok(onDisk(d.photo), d.name);
});

test("only places without a free photo show the street map instead", () => {
  assert.deepEqual(places.filter((p) => !p.images.length).map((p) => p.id).sort(), [
    "dewa-sharif", "kudiya-ghat", "nadan-mahal", "nakhas-market", "nbri-botanical-garden", "phoenix-united-mall", "sheroes-hangout", "wahid-biryani", "wave-mall-lucknow",
  ]);
});

test("the place page knows the shape of every photo, so it never cuts one", () => {
  for (const p of places) for (const i of p.images) assert.ok(i.url in PHOTO_RATIOS, `${i.url}: add it to lib/data/photo-ratios.json`);
});

test("echoes point at real places from another category", () => {
  for (const [category, list] of Object.entries(ECHOES))
    for (const { id } of list) assert.ok(places.some((p) => p.id === id && p.category !== category), id);
});
