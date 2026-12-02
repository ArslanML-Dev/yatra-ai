import { test } from "node:test";
import assert from "node:assert/strict";
import { matchesSchema, toOpenApiSchema, type JsonSchema } from "@/lib/ai/gemini";

const schema: JsonSchema = {
  type: "object",
  required: ["days", "pace"],
  properties: {
    days: { type: "integer" },
    pace: { type: "string", enum: ["relaxed", "packed"] },
    stops: { type: "array", items: { type: "string" } },
  },
};

test("matchesSchema accepts a valid nested object", () => {
  assert.equal(matchesSchema({ days: 2, pace: "relaxed", stops: ["a"] }, schema), true);
});

test("matchesSchema rejects a missing required key", () => {
  assert.equal(matchesSchema({ days: 2 }, schema), false);
});

test("matchesSchema rejects a value outside the enum", () => {
  assert.equal(matchesSchema({ days: 2, pace: "fast" }, schema), false);
});

test("matchesSchema rejects a non-integer for an integer field", () => {
  assert.equal(matchesSchema({ days: 2.5, pace: "relaxed" }, schema), false);
});

test("toOpenApiSchema uppercases types at every level and keeps enum/required", () => {
  assert.deepEqual(toOpenApiSchema(schema), {
    type: "OBJECT",
    required: ["days", "pace"],
    properties: {
      days: { type: "INTEGER" },
      pace: { type: "STRING", enum: ["relaxed", "packed"] },
      stops: { type: "ARRAY", items: { type: "STRING" } },
    },
  });
});
