import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { addLocalPlaces, didYouMean, searchSite } from "@/features/search/search-index";
import { topicFor } from "@/features/search/topics";
import { readPhoton } from "@/lib/providers/city-search";
import { TrigramIndex } from "@/lib/algo/trigram";

addLocalPlaces(JSON.parse(readFileSync("public/data/lucknow-osm.json", "utf8")));

test("did you mean corrects misspelled words", () => {
  const cases: [string, RegExp][] = [
    ["imambra", /^imambara$/],
    ["bada emambada", /imambara/],
    ["rumi darvaja", /^rumi darwaza$/],
    ["hajratganj", /^hazratganj$/],
    ["biryaani", /^biryani$/],
    ["kabaab", /^k[ae]bab/],
    ["petorl pump", /^petrol pump$/],
    ["hosptial", /^hospital$/],
    ["chikankaree", /^chikankari$/],
    ["resturant", /^restaurant$/],
    ["ambedker park", /^ambedkar park$/],
  ];
  for (const [typed, meant] of cases) assert.match(didYouMean(typed) ?? "(nothing)", meant, typed);
});

test("it stays quiet when the spelling is right, unfinished or unknown", () => {
  for (const q of ["bara imambara", "hazratg", "best biryani in lucknow", "metro", "xqzvbn", "अस्पताल", "", "24 7"]) assert.equal(didYouMean(q), null, q);
});

test("whole sentences find something", () => {
  assert.match(searchSite("where can i find the best kebab in lucknow near me").map((r) => r.title).join(), /ka?e?bab/i);
  assert.ok(searchSite("gifts for mom chikan").length > 0);
  assert.equal(searchSite("bara imambara kahan hai")[0].title, "Bara Imambara");
  assert.ok(searchSite("galauti kabab").some((r) => r.kind === "dish"));
});

test("kinds of place outside the guide are recognised, with typos", () => {
  assert.equal(topicFor("petrol pump")?.tag, "amenity:fuel");
  assert.equal(topicFor("mandir")?.tag, "amenity:place_of_worship");
  assert.equal(topicFor("cinma")?.tag, "amenity:cinema");
  assert.equal(topicFor("bara imambara"), null);
});

test("map results outside Lucknow, unnamed or repeated are dropped", () => {
  const at = (name: string | undefined, lng: number, lat: number) => ({ geometry: { coordinates: [lng, lat] }, properties: { name, osm_key: "amenity", osm_value: "fuel", district: "Aliganj" } });
  const got = readPhoton({ features: [at("HP", 80.94, 26.88), at("HP", 80.941, 26.88), at(undefined, 80.9, 26.8), at("Delhi HP", 77.2, 28.6)] }, 5);
  assert.deepEqual(got, [{ name: "HP", detail: "Fuel · Aliganj", lat: 26.88, lng: 80.94 }]);
  assert.deepEqual(readPhoton(null, 5), []);
});

test("trigrams find a word that is too far off for typo counting", () => {
  const index = new TrigramIndex();
  ["residency", "restaurant", "hazratganj"].forEach((w) => index.add(w));
  assert.equal(index.similar("rezidancy", 0.3)[0].word, "residency");
});
