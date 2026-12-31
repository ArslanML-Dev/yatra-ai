import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";
import { allLucknowPlaces } from "@/lib/data";
import { postsFor, weekOf } from "@/lib/jobs/channel-posts";
import { messagesIn, signedByWhatsApp } from "@/lib/whatsapp/bot";

test("only WhatsApp's own signature is accepted", () => {
  const good = `sha256=${createHmac("sha256", "s").update("{}").digest("hex")}`;
  assert.ok(signedByWhatsApp("{}", good, "s"));
  assert.ok(!signedByWhatsApp("{ }", good, "s") && !signedByWhatsApp("{}", null, "s") && !signedByWhatsApp("{}", good, undefined));
});

test("messages are found, and delivery notices are not messages", () => {
  const m = { id: "1", from: "919876543210", type: "text", text: { body: "hi" } };
  assert.deepEqual(messagesIn({ entry: [{ changes: [{ value: { messages: [m] } }, { value: { statuses: [{}] } }] }] }), [m]);
  assert.deepEqual(messagesIn(null), []);
});

test("four posts a week, new ones each week, all about real places", () => {
  assert.equal(weekOf("2026-12-31"), 0);
  const one = postsFor("2027-02-21", allLucknowPlaces, "https://x");
  const two = postsFor("2027-02-28", allLucknowPlaces, "https://x");
  assert.equal(one.length, 4);
  for (let i = 0; i < 4; i++) assert.notEqual(one[i].words, two[i].words);
  assert.match(postsFor("2027-05-23", allLucknowPlaces, "https://x")[0].words, /Bada Mangal/);
});
