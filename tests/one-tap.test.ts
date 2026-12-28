// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { test } from "node:test";
import assert from "node:assert/strict";
import { digest, NO_TIME, setupIntent, smsAlert, sosIntent } from "@/features/emergency/lib/one-tap";

const people = [{ name: "Ammi", phone: "9876543210" }, { name: "D'Souza", phone: "9123456789" }];
const site = "https://example.test";

test("the setup link carries the contacts the Android app reads", () => {
  const link = setupIntent(people, "Asha", site);
  assert.match(link, /^intent:\/\/sos-setup\?d=[^#']+#Intent;scheme=yatranama;package=app\.yatraai\.twa;/);
  const data = JSON.parse(decodeURIComponent(link.match(/\?d=([^#]+)#/)![1]));
  assert.deepEqual(data, { s: "Asha", c: [{ n: "Ammi", p: "9876543210" }, { n: "D'Souza", p: "9123456789" }] });
  assert.equal(digest(people), "3210.6789");
});

test("without the app, the SOS link falls back to the download page", () => {
  const link = sosIntent(NO_TIME, site);
  assert.match(link, /^intent:\/\/sos\?w=I%20need%20help%20now#Intent;/);
  assert.ok(link.includes(`S.browser_fallback_url=${encodeURIComponent(`${site}/app`)};end`));
});

test("the text says who, where and what to do, and still works with no location", () => {
  const text = smsAlert(NO_TIME, "Asha", { lat: 26.86, lng: 80.92, accuracyM: 10, at: "2026-12-29T05:00:00Z" });
  assert.match(text, /^SOS from Asha\./);
  assert.match(text, /maps\.google\.com\/\?q=26\.86000,80\.92000/);
  assert.match(text, /10:30 am/i);
  assert.doesNotMatch(smsAlert(NO_TIME, "", null), /location|undefined|null/);
});
