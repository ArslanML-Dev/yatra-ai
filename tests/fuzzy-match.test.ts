import { test } from "node:test";
import assert from "node:assert/strict";
import { editDistance, normalizeText, scoreText } from "@/features/search/fuzzy-match";
import { searchSite } from "@/features/search/search-index";

test("normalizeText strips accents, punctuation and case", () => {
  assert.equal(normalizeText("  Bara  Imāmbāra! "), "bara imambara");
});

test("editDistance counts an adjacent swap as one edit", () => {
  assert.equal(editDistance("hospital", "hsopital"), 1);
  assert.equal(editDistance("metro", "metro"), 0);
  assert.ok(editDistance("abc", "xyzxyz", 1) > 1);
});

test("scoreText ranks exact above prefix above typo, and rejects misses", () => {
  const exact = scoreText("metro", "Lucknow Metro");
  const prefix = scoreText("met", "Lucknow Metro");
  const typo = scoreText("mtero", "Lucknow Metro");
  assert.ok(exact > prefix && prefix > typo && typo > 0);
  assert.equal(scoreText("airport", "Lucknow Metro"), 0);
});

test("every query word has to match", () => {
  assert.equal(scoreText("hospital food", "City hospital"), 0);
});

test("site search finds places, features and Hindi terms despite typos", () => {
  assert.equal(searchSite("bara imambra")[0]?.title, "Bara Imambara");
  assert.ok(searchSite("hospitl").some((r) => r.href.startsWith("/essentials")));
  assert.equal(normalizeText("अस्पताल"), "अस्पताल");
  assert.ok(searchSite("अस्पताल").some((r) => r.href.startsWith("/essentials")));
  assert.equal(searchSite("sos")[0]?.href, "/sos");
  assert.deepEqual(searchSite("   "), []);
});
