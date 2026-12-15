import { test } from "node:test";
import assert from "node:assert/strict";
import { detectLanguage } from "@/lib/i18n/detect-language";

test("Devanagari text is Hindi", () => {
  assert.equal(detectLanguage("दिन 2 का लंच शाकाहारी कर दो"), "hi");
});

test("romanised Hindi with common words is Hinglish", () => {
  assert.equal(detectLanguage("day 2 ka lunch veg kar do aur day 1 halka karo"), "hinglish");
});

test("plain English stays English", () => {
  assert.equal(detectLanguage("swap day 2 lunch for something veg and make day 1 lighter"), "en");
});

test("one stray word that looks Hindi is not enough", () => {
  assert.equal(detectLanguage("add a place near Hazratganj market ka"), "en");
});
