import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { narratorChunks, pickVoice } from "@/features/audio-guide/lib/speech";
import { ttsBody } from "@/lib/ai/tts";
import { PHRASE_LANGUAGES, hasTwoVoices } from "@/lib/i18n/languages";
import { flightMinutes, parseFlightNo } from "@/features/transport/flights/flight";

const read = (path: string) => readFileSync(new URL(`../public/${path}`, import.meta.url));

test("a man is offered only where a man was recorded", () => {
  assert.ok(hasTwoVoices("hi-IN") && hasTwoVoices("ur-IN"));
  assert.ok(!hasTwoVoices("te-IN") && !hasTwoVoices("fr-FR"));
});

test("each greeting file is the greeting from its pack", () => {
  for (const l of PHRASE_LANGUAGES)
    for (const v of hasTwoVoices(l) ? ["f", "m"] : ["f"])
      assert.equal(read(`voice/hello-${l}-${v}.mp3`).toString("base64"), JSON.parse(read(`voice/nav-${l}-${v}.json`).toString()).hello, `${l}-${v}`);
});

test("the chosen voice reaches the device and the narrator", () => {
  const voices = [{ lang: "en-IN", name: "Microsoft Heera" }, { lang: "en-IN", name: "Microsoft Ravi" }, { lang: "ta-IN", name: "Google Tamil Female" }];
  assert.equal(pickVoice(voices, "en-IN", "man")?.name, "Microsoft Ravi");
  assert.equal(pickVoice(voices, "en-IN", "woman")?.name, "Microsoft Heera");
  assert.equal(pickVoice(voices, "ta-IN", "man")?.name, "Google Tamil Female");
  assert.match(JSON.stringify(ttsBody("x", "Tamil", false, "man")), /Charon/);
  assert.match(JSON.stringify(ttsBody("x", "Tamil")), /Kore/);
});

test("the narrator starts with a short passage and loses no words", () => {
  const text = "One sentence about the gate of the old city here. ".repeat(20).trim();
  const chunks = narratorChunks(text);
  assert.ok(chunks[0].length <= 160 && chunks[1].length > 160);
  assert.equal(chunks.join(" "), text);
  assert.deepEqual(narratorChunks(""), []);
});

test("Lucknow's direct flights match the route files and have numbers a ticket would show", () => {
  const direct = JSON.parse(read("flights/lucknow.json").toString()) as Record<string, [string[], string[]]>;
  assert.ok(direct.DEL && direct.BOM && direct.DXB);
  for (const [city, ways] of Object.entries(direct))
    ways.forEach((list, way) => {
      assert.ok(list.length > 0, city);
      for (const f of list) {
        assert.ok(parseFlightNo(f), f);
        const route = JSON.parse(read(`flights/routes/${f.slice(0, 3)}.json`).toString())[f.slice(3)] as string;
        assert.ok(route.includes(way === 0 ? `${city}-LKO` : `LKO-${city}`), `${f} ${route}`);
      }
    });
  assert.equal(flightMinutes(420), 55);
});
