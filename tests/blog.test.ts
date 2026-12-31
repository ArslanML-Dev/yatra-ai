import assert from "node:assert/strict";
import test from "node:test";
import { ALL_TOPICS, articles, festivalsOf } from "@/lib/blog/topics";
import { allLucknowPlaces } from "@/lib/data";
import { tokenAge } from "@/lib/jobs/daily";

test("a new article every Monday, each about real places or festivals", () => {
  const known = new Set(allLucknowPlaces.map((p) => p.id));
  assert.equal(new Set(ALL_TOPICS.map((t) => t.slug)).size, ALL_TOPICS.length);
  for (const t of ALL_TOPICS) {
    for (const id of t.places) assert.ok(known.has(id), `${t.slug}: ${id}`);
    assert.ok(t.places.length || festivalsOf(t.month!).length, t.slug);
  }
  assert.equal(articles("2026-12-31").length, 3);
  assert.equal(articles("2027-01-03").length, 3);
  assert.equal(articles("2027-01-04").length, 4);
  for (const t of ALL_TOPICS.slice(3)) assert.equal(new Date(t.on).getUTCDay(), 1);
  // A month's festivals come out before that month is over.
  for (const t of ALL_TOPICS) if (t.month) assert.ok(t.on < `2027-${String(t.month).padStart(2, "0")}-20`, `${t.slug} ${t.on}`);
});

test("the WhatsApp token's age", () => {
  assert.equal(tokenAge("2027-01-01", "2027-02-25"), 55);
  assert.equal(tokenAge(undefined, "2027-02-25"), null);
});
