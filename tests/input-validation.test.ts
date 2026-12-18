import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeIndianMobile, sanitizeContactName, sanitizeSearchQuery } from "@/lib/security/input";

test("search queries are trimmed, cleaned and capped", () => {
  assert.equal(sanitizeSearchQuery("  bara\u0000 imambara"), "bara imambara");
  assert.equal(sanitizeSearchQuery("x".repeat(200)).length, 80);
});

test("contact names lose markup characters", () => {
  assert.equal(sanitizeContactName(' <script>"Ammi"</script> '), "scriptAmmi/script");
});

test("Indian mobile numbers are normalized or rejected", () => {
  assert.equal(normalizeIndianMobile("+91 98765-43210"), "9876543210");
  assert.equal(normalizeIndianMobile("09876543210"), "9876543210");
  assert.equal(normalizeIndianMobile("12345"), null);
  assert.equal(normalizeIndianMobile("5876543210"), null);
  assert.equal(normalizeIndianMobile("98765 43210; DROP TABLE"), null);
});
