import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { allLucknowPlaces } from "@/lib/data";
import { PLACE_STORIES } from "@/lib/data/place-stories";
import { textKey } from "@/features/audio-guide/lib/text-key";
import { NAV_PHRASES, distanceId, stepPhrases, turnId } from "@/features/transport/directions/nav-phrases";
import { NAV_TEXT, navPhrase } from "@/features/transport/directions/nav-text";
import { spokenIn, stepIn } from "@/features/transport/directions/navigation";
import { LANGUAGES, PHRASE_LANGUAGES, hasTwoVoices } from "@/lib/i18n/languages";
import { awayChoices } from "@/features/transport/directions/choices";
import { readPhotonIndia } from "@/lib/providers/city-search";
import { inIndia } from "@/lib/geo/position";

const VOICES = ["en-f", "en-m", "hi-f", "hi-m"];
const file = (path: string) => new URL(`../public/voice/${path}`, import.meta.url);

test("every place has a story, recorded in every voice", () => {
  const keys = new Set(JSON.parse(readFileSync(new URL("../features/audio-guide/lib/recorded-keys.json", import.meta.url), "utf8")));
  for (const { id } of allLucknowPlaces) {
    assert.ok(PLACE_STORIES[id], id);
    for (const voice of VOICES) {
      const key = textKey(PLACE_STORIES[id][voice.slice(0, 2) as "en" | "hi"]);
      assert.ok(keys.has(key) && existsSync(file(`${voice}/${key}.mp3`)), `${id} in ${voice}: run scripts/voice/record.py`);
    }
  }
});

test("every navigation phrase is recorded in every voice", () => {
  for (const voice of PHRASE_LANGUAGES.flatMap((l) => (hasTwoVoices(l) ? [`${l}-f`, `${l}-m`] : [`${l}-f`]))) {
    const pack = JSON.parse(readFileSync(file(`nav-${voice}.json`), "utf8")) as Record<string, string>;
    for (const id of Object.keys(NAV_PHRASES)) assert.ok(pack[id]?.length > 1000, `${id} in ${voice}`);
  }
});

test("any distance and any turn has a phrase", () => {
  for (let m = 0; m < 3_000_000; m = m * 1.3 + 3) assert.ok(NAV_PHRASES[distanceId(m)], String(m));
  assert.equal(distanceId(198), "200m");
  assert.equal(distanceId(2200), "2000m");
  for (const type of ["turn", "new name", "continue", "end of road", "fork", "on ramp", "off ramp", "merge", "roundabout", "rotary", "roundabout turn", "arrive", "use lane"])
    for (const modifier of [undefined, "left", "right", "slight left", "slight right", "sharp left", "sharp right", "straight", "uturn"])
      for (const exit of [undefined, 0, 2, 9]) assert.ok(NAV_PHRASES[turnId({ type, modifier, exit })], `${type} ${modifier}`);
  assert.deepEqual(stepPhrases({ text: "", km: 1, type: "turn", modifier: "left" }, 50, true), ["now", "left"]);
});

test("a road trip outside Lucknow has highway time and no Lucknow fare", () => {
  const route = { km: 550, minutes: 400, line: [[77.2, 28.6], [80.9, 26.8]] as [number, number][], steps: [], estimated: false };
  const [c] = awayChoices([route], { lat: 26.8, lng: 80.9 }, 18);
  assert.deepEqual([c.minutes, c.route.minutes, c.cost.high, c.noFare], [500, 500, 0, true]);
});

test("the route map finds places across India, and only there", () => {
  const at = (name: string, countrycode: string, state: string) => ({ geometry: { coordinates: [77, 28] as [number, number] }, properties: { name, countrycode, state } });
  assert.deepEqual(readPhotonIndia({ features: [at("India Gate", "IN", "Delhi"), at("India Gate", "IN", "Delhi"), at("Lahore", "PK", "Punjab")] }, 5).map((r) => `${r.name}, ${r.detail}`), ["India Gate, Delhi"]);
  assert.ok(inIndia({ lat: 9.93, lng: 76.27 }) && inIndia({ lat: 34.1, lng: 74.8 }) && !inIndia({ lat: 51.5, lng: -0.1 }));
});

test("every language in the picker has every navigation phrase, and left never reads like right", () => {
  for (const { code } of LANGUAGES) {
    const lang = code.split("-")[0];
    if (lang === "en" || lang === "hi") continue;
    const text = NAV_TEXT[lang];
    assert.ok(text, lang);
    const lines = Object.keys(NAV_PHRASES).map((id) => navPhrase(text, id));
    for (const line of lines) assert.ok(line && !/[{}]|undefined/.test(line), `${lang}: ${line}`);
    assert.equal(new Set(lines).size, lines.length, `${lang} has two phrases that read the same`);
  }
});

test("a turn reads in the chosen language, with the road's name apart", () => {
  const step = { text: "Turn left onto Station Road", name: "Station Road", km: 1, type: "turn", modifier: "left" };
  assert.deepEqual(stepIn(step, "ta-IN"), { text: "இடதுபுறம் திரும்பவும்", road: "Station Road" });
  assert.equal(spokenIn(step, 347, "ta-IN"), "350 மீட்டருக்குப் பிறகு, இடதுபுறம் திரும்பவும்");
  assert.equal(stepIn(step, "en-IN").text, step.text);
});
