import assert from "node:assert/strict";
import { isUuid } from "../src/lib/validation.ts";

assert.ok(isUuid("12345678-1234-1234-1234-123456789abc"));
assert.ok(isUuid("ABCDEFAB-1234-1234-1234-ABCDEFABCDEF"));
for (const input of ["", "1234", " 12345678-1234-1234-1234-123456789abc", "12345678-1234-1234-1234-123456789abz", "12345678-1234-1234-1234-123456789abc;drop table users"]) {
  assert.equal(isUuid(input), false);
}
console.log("PASS: shared UUID validation rejects malformed input");
