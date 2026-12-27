import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { sendResetLink, setNewPassword } from "../features/account/lib/supabase-auth";

const realFetch = globalThis.fetch;
const answer = (status: number, body: object = {}) => {
  globalThis.fetch = async () => Response.json(body, { status });
};
Object.assign(globalThis, { window: { location: { origin: "https://example.test" } } });
afterEach(() => {
  globalThis.fetch = realFetch;
});

test("asking for a reset link never says whether the email has an account", async () => {
  answer(200);
  const known = await sendResetLink("a@example.com");
  answer(400, { error_code: "email_address_not_authorized" });
  assert.deepEqual(await sendResetLink("a@example.com"), known);
  answer(429);
  assert.deepEqual(await sendResetLink("a@example.com"), known);
});

test("a used or expired link can't set a password", async () => {
  answer(403, { error_code: "session_not_found" });
  assert.match((await setNewPassword("token", "new-password")) ?? "", /expired/);
  answer(200);
  assert.equal(await setNewPassword("token", "new-password"), null);
});
