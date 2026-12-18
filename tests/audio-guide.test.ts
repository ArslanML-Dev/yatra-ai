import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_CHUNK, pickVoice, splitForSpeech } from "@/features/audio-guide/lib/speech";
import { buildEarthUrl } from "@/lib/geo/earth-url";

test("splitForSpeech keeps short text as one chunk", () => {
  assert.deepEqual(splitForSpeech("  A short story.  "), ["A short story."]);
  assert.deepEqual(splitForSpeech("   "), []);
});

test("splitForSpeech splits on English and Hindi sentence ends, under the chunk limit", () => {
  const en = "The gate was built in 1784. ".repeat(20);
  const chunks = splitForSpeech(en);
  assert.ok(chunks.length > 1);
  assert.ok(chunks.every((c) => c.length <= MAX_CHUNK));
  assert.equal(chunks.join(" ").replace(/\s+/g, " "), en.trim().replace(/\s+/g, " "));

  const hi = "यह द्वार 1784 में बना था। ".repeat(20);
  const hiChunks = splitForSpeech(hi);
  assert.ok(hiChunks.length > 1);
  assert.ok(hiChunks.every((c) => c.length <= MAX_CHUNK && c.endsWith("।")));
});

test("splitForSpeech hard-splits a very long sentence at spaces", () => {
  const long = Array.from({ length: 80 }, (_, i) => `word${i}`).join(" ");
  const chunks = splitForSpeech(long);
  assert.ok(chunks.length > 1);
  assert.ok(chunks.every((c) => c.length <= MAX_CHUNK));
  assert.equal(chunks.join(" "), long);
});

test("splitForSpeech keeps decimals and abbreviations inside one sentence", () => {
  assert.deepEqual(splitForSpeech("It is 3.5 km away, e.g. by metro. Go early."), [
    "It is 3.5 km away, e.g. by metro. Go early.",
  ]);
  const chunks = splitForSpeech("It is 3.5 km away. ".repeat(20));
  assert.ok(chunks.every((c) => !/\d\.\s\d/.test(c)));
});

test("splitForSpeech never exceeds the chunk limit, even for one unspaced token", () => {
  const chunks = splitForSpeech("x".repeat(500));
  assert.ok(chunks.every((c) => c.length <= MAX_CHUNK));
  assert.equal(chunks.join(""), "x".repeat(500));
  assert.deepEqual(splitForSpeech("..."), []);
});

const v = (lang: string, name = lang, localService = true) => ({ lang, name, localService });

test("pickVoice prefers an on-device voice so the guide works offline", () => {
  const voices = [v("hi-IN", "Google Hindi", false), v("hi-IN", "Device Hindi", true)];
  assert.equal(pickVoice(voices, "hi-IN")?.name, "Device Hindi");
  assert.equal(pickVoice([v("hi-IN", "Google Hindi", false)], "hi-IN")?.name, "Google Hindi");
});

test("pickVoice prefers an exact language match, then the same base language", () => {
  const voices = [v("en-US"), v("en-IN"), v("hi_IN", "Hindi")];
  assert.equal(pickVoice(voices, "en-IN")?.lang, "en-IN");
  assert.equal(pickVoice(voices, "hi-IN")?.name, "Hindi");
  assert.equal(pickVoice([v("en-GB")], "en-IN")?.lang, "en-GB");
});

test("pickVoice returns null when the device has no voice for the language", () => {
  assert.equal(pickVoice([v("en-US")], "hi-IN"), null);
  assert.equal(pickVoice([], "en-IN"), null);
});

test("buildEarthUrl opens a tilted Google Earth view of the coordinates", () => {
  const url = buildEarthUrl({ lat: 26.869, lng: 80.9125 });
  assert.equal(url, "https://earth.google.com/web/@26.869,80.9125,0a,800d,35y,0h,60t,0r");
});
