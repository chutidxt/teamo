import assert from "node:assert/strict";
import {
  appUrl,
  callbackPath,
  confirmationType,
  validEmail,
  validConfirmationToken,
  emailDeliveryFailed,
} from "../src/lib/auth-email.ts";
import { authError } from "../src/lib/errors.ts";
import { passwordError } from "../src/lib/password.ts";
assert.equal(emailDeliveryFailed(null), false);
for (const error of [{ status: 0 }, {}, { status: 500 }, { status: 401 }])
  assert.equal(emailDeliveryFailed(error), true);
for (const status of [400, 404, 422, 429])
  assert.equal(emailDeliveryFailed({ status }), false);
assert.equal(validEmail("student@mail.kmutt.ac.th"), true);
for (const email of [
  "",
  "bad",
  "a@@example.com",
  "a b@example.com",
  "a".repeat(255) + "@x.com",
])
  assert.equal(validEmail(email), false);
assert.equal(passwordError("long-enough", "long-enough"), undefined);
assert.ok(passwordError("short", "short"));
assert.ok(passwordError("12345678", "12345679"));
assert.ok(passwordError("x".repeat(129), "x".repeat(129)));
assert.equal(passwordError("x".repeat(64), "x".repeat(64)), undefined);
assert.ok(passwordError("x".repeat(65), "x".repeat(65)));
assert.equal(confirmationType("signup"), "signup");
assert.equal(confirmationType("recovery"), "recovery");
for (const type of ["invite", "email_change", "magiclink", null, ["signup"]])
  assert.equal(confirmationType(type), null);
assert.equal(callbackPath("/reset-password"), "/reset-password");
assert.equal(callbackPath(null), "/", "Sign-in without a destination must go to Home.");
for (const path of [
  "//evil.com",
  "/\\evil.com",
  "https://evil.com",
  "/account",
])
  assert.equal(callbackPath(path), "/");
const previous = process.env.APP_URL;
for (const url of [
  "https://teamo.example",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
]) {
  process.env.APP_URL = url;
  assert.equal(appUrl(), url);
}
for (const url of [
  "http://evil.com",
  "https://user:pass@teamo.example",
  "https://teamo.example/path",
  "https://teamo.example?x=1",
  "javascript:alert(1)",
]) {
  process.env.APP_URL = url;
  assert.throws(appUrl);
}
if (previous === undefined) delete process.env.APP_URL;
else process.env.APP_URL = previous;
assert.equal(
  authError({ message: "SECRET DATABASE DETAILS" }),
  "We could not complete this request. Please try again later.",
);
assert.ok(authError({ code: "over_email_send_rate_limit" }).includes("wait"));
assert.equal(
  authError({ code: "oauth_failed", message: "PRIVATE_PROVIDER_DETAILS" }),
  "Microsoft sign-in was canceled or could not be completed. Try again with your KMUTT account.",
);
console.log(
  "PASS: Auth validation, trusted origin, redirect restrictions, confirmation types and safe errors",
);

assert.ok(validConfirmationToken("pkce_" + "a".repeat(56)));
for (const value of [
  null,
  ["token"],
  "short",
  "a".repeat(257),
  "<script>bad token</script>",
])
  assert.equal(validConfirmationToken(value), false);
console.log("PASS: opaque PKCE tokens accepted; malformed tokens rejected");
