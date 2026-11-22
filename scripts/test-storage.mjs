import assert from "node:assert/strict";
import {
  extensionFor,
  hasValidImageSignature,
  IMAGE_MAX_SIZE_BYTES,
  isBucketImageUrl,
  isImageContentType,
  isValidEnv,
  normalizeBase,
  buildKey,
  parseOwnImage,
  validateImage,
} from "../src/lib/storage/image-rules.ts";

// Pure checks only: no R2 or Supabase connection and no environment variables are needed.

// --- Content types and size limit
assert.ok(isImageContentType("image/jpeg") && isImageContentType("image/png") && isImageContentType("image/webp"));
for (const type of ["image/gif", "image/svg+xml", "application/pdf", "text/html", ""]) {
  assert.equal(isImageContentType(type), false, type);
}
assert.equal(IMAGE_MAX_SIZE_BYTES, 2 * 1024 * 1024);
assert.deepEqual(["image/jpeg", "image/png", "image/webp"].map(extensionFor), ["jpg", "png", "webp"]);
console.log("PASS: only JPEG, PNG and WebP are accepted, 2 MB limit");

// --- File signatures (a renamed non-image must be rejected)
const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 0]);
const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
const webp = Uint8Array.from([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);
const text = new TextEncoder().encode("<html>not an image</html>");
assert.ok(hasValidImageSignature("image/jpeg", jpeg));
assert.ok(hasValidImageSignature("image/png", png));
assert.ok(hasValidImageSignature("image/webp", webp));
assert.equal(hasValidImageSignature("image/jpeg", png), false);
assert.equal(hasValidImageSignature("image/png", jpeg), false);
assert.equal(hasValidImageSignature("image/webp", jpeg), false);
assert.equal(hasValidImageSignature("image/jpeg", text), false);
assert.equal(hasValidImageSignature("image/png", new Uint8Array()), false);
// RIFF without the WEBP marker (for example a WAV file) is not a WebP image
assert.equal(hasValidImageSignature("image/webp", Uint8Array.from([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x41, 0x56, 0x45])), false);
console.log("PASS: file signatures match the declared type");

// --- Environment names (R2_ENV)
for (const env of ["local", "prod", "dev-opal", "dev-max", "a", "a".repeat(30), "0abc"]) assert.ok(isValidEnv(env), env);
for (const env of ["", "Local", "dev_opal", "-dev", "a".repeat(31), "dev/opal", "dev opal", "..", "dev.opal"]) {
  assert.equal(isValidEnv(env), false, env);
}
console.log("PASS: environment names are restricted to safe characters");

// --- Server-side check of an uploaded file (declared type + size + real file signature)
assert.equal(validateImage("image/jpeg", jpeg), null);
assert.equal(validateImage("image/png", png), null);
assert.equal(validateImage("image/webp", webp), null);
assert.match(validateImage("image/jpeg", new Uint8Array()), /Choose an image/);
assert.match(validateImage("image/gif", jpeg), /Only JPEG, PNG and WebP/);
assert.match(validateImage("", jpeg), /Only JPEG, PNG and WebP/);
assert.match(validateImage("image/png", jpeg), /not a valid image/); // declared PNG but JPEG bytes
assert.match(validateImage("image/jpeg", text), /not a valid image/); // renamed non-image
const huge = new Uint8Array(IMAGE_MAX_SIZE_BYTES + 1);
huge.set(jpeg);
assert.match(validateImage("image/jpeg", huge), /2 MB or smaller/);
const exact = new Uint8Array(IMAGE_MAX_SIZE_BYTES);
exact.set(jpeg);
assert.equal(validateImage("image/jpeg", exact), null); // exactly 2 MB is allowed
console.log("PASS: uploaded files are checked for type, size and real signature");

// --- Key format and which URLs we treat as our own images (used before saving and before deleting)
const BASE = "https://pub-example.r2.dev";
const ENV = "dev-opal";
const id = "8520a64b-45ec-48ba-9429-7b5376eb05ea";
assert.equal(normalizeBase(BASE), `${BASE}/`);
assert.equal(normalizeBase(`${BASE}/`), `${BASE}/`);
assert.equal(buildKey(ENV, id, "image/webp"), `images/${ENV}/${id}.webp`);
assert.equal(buildKey(ENV, id, "image/jpeg"), `images/${ENV}/${id}.jpg`);
assert.throws(() => buildKey("Bad Env", id, "image/png"), /INVALID_ENV/);

for (const publicUrl of [BASE, `${BASE}/`]) {
  for (const ext of ["jpg", "png", "webp"]) {
    const key = `images/${ENV}/${id}.${ext}`;
    assert.equal(parseOwnImage(`${BASE}/${key}`, publicUrl, ENV), key);
  }
}

const rejected = [
  `https://evil.example.com/images/${ENV}/${id}.webp`, // another host
  `${BASE}.evil.example.com/images/${ENV}/${id}.webp`, // host that merely starts with our base
  `${BASE}/images/other-env/${id}.webp`, // another environment's image
  `${BASE}/pending/${ENV}/${id}.webp`, // the old temporary zone no longer exists
  `${BASE}/images/${id}.webp`, // old format without an environment
  `${BASE}/images/${ENV}/${id}.gif`, // unsupported extension
  `${BASE}/images/${ENV}/${id}.webp?x=1`, // query string
  `${BASE}/images/${ENV}/${id}.webp#frag`, // fragment
  `${BASE}/images/${ENV}/../other/${id}.webp`, // path traversal
  `${BASE}/images/${ENV}/sub/${id}.webp`, // nested path
  `${BASE}/other/${ENV}/${id}.webp`, // wrong prefix
  `${BASE}/images/${ENV}/${id.toUpperCase()}.webp`, // we only generate lower-case UUIDs
  `${BASE}/images/${ENV}/not-a-uuid.webp`,
  `${BASE}/images/${ENV}/${id}`, // no extension
  `${BASE}/`,
  "",
  "javascript:alert(1)",
];
for (const url of rejected) assert.equal(parseOwnImage(url, BASE, ENV), null, url);
// An invalid environment name never matches anything (so a bad R2_ENV cannot widen what we accept)
assert.equal(parseOwnImage(`${BASE}/images/${ENV}/${id}.webp`, BASE, ""), null);
assert.equal(parseOwnImage(`${BASE}/images/.*/${id}.webp`, BASE, ".*"), null);
console.log("PASS: only images this environment uploaded (images/<R2_ENV>/<uuid>.<ext>) are accepted or deletable");

// --- Rendering: any environment's photo in our bucket is shown; anything else is dropped so an
// API-set URL on another server cannot learn a viewer's IP address.
assert.ok(isBucketImageUrl(`${BASE}/images/${ENV}/${id}.webp`, BASE));
assert.ok(isBucketImageUrl(`${BASE}/images/other-env/${id}.jpg`, `${BASE}/`));
for (const url of rejected.filter((u) => !u.includes("/images/other-env/"))) assert.equal(isBucketImageUrl(url, BASE), false, url);
assert.equal(isBucketImageUrl("https://tracker.example.com/pixel.png", BASE), false);
assert.equal(isBucketImageUrl(`${BASE}/images/${ENV}/${id}.webp`, ""), false); // storage not configured
assert.equal(isBucketImageUrl(`http://pub.example/images/${ENV}/${id}.webp`, "http://pub.example"), false); // https only
console.log("PASS: pages render only photos stored in our bucket");
