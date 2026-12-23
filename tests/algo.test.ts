import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { KdTree } from "@/lib/algo/kd-tree";
import { topK } from "@/lib/algo/top-k";
import { haversineDistanceKm } from "@/lib/geo/distance";
import { nearbyFromSnapshot, type Snapshot } from "@/lib/providers/snapshot-essentials-provider";
import { scoreText } from "@/features/search/fuzzy-match";
import { TextIndex } from "@/features/search/text-index";
import { addLocalPlaces, getSearchIndex, searchSite } from "@/features/search/search-index";

const snapshot = JSON.parse(readFileSync(new URL("../public/data/lucknow-osm.json", import.meta.url), "utf8")) as Snapshot;
const HAZRATGANJ = { lat: 26.8505, lng: 80.9425 };

test("the k-d tree finds exactly what measuring every point finds", () => {
  const rows = Object.values(snapshot.cats).flat();
  const at = (r: (typeof rows)[number]) => ({ lat: r[2], lng: r[3] });
  const tree = new KdTree(rows, at);
  for (const center of [HAZRATGANJ, { lat: 26.76, lng: 80.88 }, { lat: 26.95, lng: 81.05 }]) {
    for (const km of [0.5, 2, 5, 15]) {
      const slow = rows.filter((r) => haversineDistanceKm(center, at(r)) <= km).map((r) => r[0]).sort();
      assert.deepEqual(tree.within(center, km).map((f) => f.item[0]).sort(), slow);
    }
  }
  assert.deepEqual(new KdTree<number>([], () => HAZRATGANJ).within(HAZRATGANJ, 5), []);
});

test("top-k keeps the best in order, and ties in their first order", () => {
  assert.deepEqual(topK([3, 9, 1, 7, 9], 3, (n) => n), [9, 9, 7]);
  assert.deepEqual(topK(["a", "b", "c"], 2, () => 1), ["a", "b"]);
  assert.deepEqual(topK([], 3, () => 1), []);
});

test("nearby results are nearest first and capped", () => {
  const found = nearbyFromSnapshot(snapshot, HAZRATGANJ, ["hospital", "food", "shop"], 15);
  assert.equal(found.length, 150);
  for (let i = 1; i < found.length; i++) assert.ok(found[i].distanceKm >= found[i - 1].distanceKm);
});

test("the text index scores every entry the way scoreText does", () => {
  const texts = getSearchIndex().map((e) => `${e.title} ${e.subtitle} ${e.keywords}`);
  const index = new TextIndex();
  texts.forEach((t, i) => index.add(i, t));
  const queries = ["bara imambra", "mtero", "hazrat ganj", "kebab", "chauk", "rumi darwaja", "hospitl", "अस्पताल", "bara imambara timings", "sos", "zz", "pr", "chikan market old", "ambedkar park night view"];
  for (const query of queries) {
    for (const loose of [false, true]) {
      const got = index.search(query, loose);
      texts.forEach((t, i) => assert.ok(Math.abs((got.get(i) ?? 0) - scoreText(query, t, loose)) < 1e-9, `${query} / ${t}`));
    }
  }
});

test("search also finds map places by name, after our own guide", () => {
  addLocalPlaces(snapshot);
  const named = snapshot.cats.hospital!.find((r) => r[1].split(" ").length > 2)![1];
  assert.ok(searchSite(named).some((r) => r.kind === "local" && r.title === named));
  assert.notEqual(searchSite("hospital")[0].kind, "local");
  assert.equal(searchSite("bara imambara")[0].title, "Bara Imambara");
  assert.equal(searchSite("metro")[0].kind, "feature");
});
