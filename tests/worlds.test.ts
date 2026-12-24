import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CATEGORY_WORLD } from "@/lib/theme/worlds";

const css = readFileSync(new URL("../app/worlds.css", import.meta.url), "utf8");

test("every category has its own world, with colours for the page and for a tile", () => {
  const worlds = Object.values(CATEGORY_WORLD);
  assert.equal(new Set(worlds).size, worlds.length);
  for (const w of worlds) {
    assert.ok(css.includes(`:root:has([data-world="${w}"]) { --h:`), `${w} colours the page`);
    assert.ok(css.includes(`[data-tint="${w}"] > .cut`), `${w} has a card shape`);
  }
});
