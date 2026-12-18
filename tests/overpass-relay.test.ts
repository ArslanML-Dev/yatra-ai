import { test } from "node:test";
import assert from "node:assert/strict";
import { buildQuery } from "@/lib/providers/overpass-essentials-provider";
import { isAllowedOverpassQuery } from "@/app/api/overpass/route";

test("relay accepts the queries the app builds", () => {
  const center = { lat: 26.8467, lng: 80.9462 };
  assert.ok(isAllowedOverpassQuery(buildQuery(center, ["hospital"], 1500)));
  assert.ok(isAllowedOverpassQuery(buildQuery(center, ["hospital", "pharmacy", "atm", "police", "grocery", "food", "mall", "toilet"], 800)));
});

test("relay rejects anything else", () => {
  assert.equal(isAllowedOverpassQuery("[out:json];node(1);out;"), false);
  assert.equal(isAllowedOverpassQuery('[out:json][timeout:15];(\nnode["amenity"~"^(x)$"](around:1500,26.8,80.9);\n);out body;'), false);
  assert.equal(isAllowedOverpassQuery(""), false);
});
