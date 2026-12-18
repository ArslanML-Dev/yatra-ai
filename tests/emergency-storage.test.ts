import { test } from "node:test";
import assert from "node:assert/strict";
import { parseContacts, parseLastLocation, smsLink } from "@/features/emergency/lib/emergency-storage";

test("stored contacts are re-validated and capped at five", () => {
  const raw = [
    { name: "Ammi", phone: "+91 98765 43210" },
    { name: "Bad", phone: "12" },
    { name: "", phone: "9876543211" },
    ...Array.from({ length: 6 }, (_, i) => ({ name: `C${i}`, phone: `987654321${i}` })),
  ];
  const contacts = parseContacts(raw);
  assert.equal(contacts.length, 5);
  assert.deepEqual(contacts[0], { name: "Ammi", phone: "9876543210" });
  assert.deepEqual(parseContacts("not a list"), []);
});

test("a last location needs numeric coordinates and a time", () => {
  assert.equal(parseLastLocation({ lat: "26", lng: 80, at: "x" }), null);
  assert.deepEqual(parseLastLocation({ lat: 26.8, lng: 80.9, at: "2026-12-18T10:00:00Z" }), {
    lat: 26.8,
    lng: 80.9,
    accuracyM: 0,
    at: "2026-12-18T10:00:00Z",
  });
});

test("one SMS link reaches every trusted contact", () => {
  assert.equal(smsLink(["9876543210", "9123456789"], "Help me"), "sms:+919876543210,+919123456789?body=Help%20me");
});
