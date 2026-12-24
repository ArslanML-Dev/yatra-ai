import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { LUCKNOW_DISHES } from "@/lib/data/lucknow-dishes";
import { ECHOES } from "@/lib/data/lucknow-echoes";
import { WIDE_PHOTOS } from "@/lib/data/wide-photos";
import { HOUR_VERSES, verseForHour } from "@/lib/data/lucknow-verses";

const onDisk = (url: string) => existsSync(new URL(`../public${url}`, import.meta.url));
const places = await getPlaceProvider("lucknow").getAllPlaces("lucknow");

test("every place and dish photo is stored with the site, so no other server can refuse it", () => {
  for (const p of places) for (const i of p.images) assert.ok(onDisk(i.url), `${p.id}: ${i.url}`);
  for (const d of LUCKNOW_DISHES) assert.ok(onDisk(d.photo), d.name);
});

test("only the two malls without a free photo show the plain tile", () => {
  assert.deepEqual(places.filter((p) => !p.images.length).map((p) => p.id).sort(), ["phoenix-united-mall", "wave-mall-lucknow"]);
});

test("echoes point at real places from another category", () => {
  for (const [category, list] of Object.entries(ECHOES))
    for (const { id } of list) assert.ok(places.some((p) => p.id === id && p.category !== category), id);
});

test("every hour has a verse", () => {
  for (const h of HOUR_VERSES) assert.equal(verseForHour(h.from), h);
  assert.equal(verseForHour(3).from, 23);
  assert.equal(verseForHour(5).from, 5);
  assert.equal(verseForHour(18).from, 16);
});

test("every wide photo is stored in both sizes", () => {
  for (const name of Object.keys(WIDE_PHOTOS)) for (const width of [900, 1800]) assert.ok(onDisk(`/lucknow/wide/${name}-${width}.webp`), name);
});
