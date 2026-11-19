// Administrative setup only: secrets never enter the Next.js environment.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";

const mode = process.argv[2] ?? "--check";
assert.ok(["--check", "--apply"].includes(mode), "Use --check or --apply.");
const root = new URL("../", import.meta.url);
const deploy = parseEnv(readFileSync(new URL(".env.deploy", root), "utf8"));
const azure = parseEnv(readFileSync(new URL(".env.microsoft", root), "utf8"));
assert.equal(deploy.SUPABASE_PROJECT_REF, "yutcqhjqaqdkmumkgsek", "Unexpected Supabase project.");
assert.equal(azure.AZURE_CLIENT_ID, "8dcdd890-8335-46e5-b7d9-e720cf09c8c8", "Unexpected Entra app.");
assert.equal(azure.AZURE_TENANT_ID, "6f4432dc-20d2-441d-b1db-ac3380ba633d", "Unexpected Entra tenant.");
assert.ok(deploy.SUPABASE_ACCESS_TOKEN && azure.AZURE_CLIENT_SECRET, "Missing private credentials.");
const endpoint = `https://api.supabase.com/v1/projects/${deploy.SUPABASE_PROJECT_REF}/config/auth`;
async function request(options = {}) {
  const response = await fetch(endpoint, {
    ...options,
    headers: { Authorization: `Bearer ${deploy.SUPABASE_ACCESS_TOKEN}`, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(30_000),
  });
  assert.ok(response.ok, `Supabase Auth configuration request failed (HTTP ${response.status}).`);
  return response.json();
}
const expected = {
  external_azure_enabled: true,
  external_azure_client_id: azure.AZURE_CLIENT_ID,
  external_azure_url: `https://login.microsoftonline.com/${azure.AZURE_TENANT_ID}`,
};
const before = await request();
assert.equal(before.hook_before_user_created_enabled, true, "KMUTT signup hook must stay enabled.");
assert.equal(before.mailer_allow_unverified_email_sign_ins, false, "Unverified email sign-in must remain disabled.");
if (mode === "--apply") {
  await request({ method: "PATCH", body: JSON.stringify({ ...expected, external_azure_secret: azure.AZURE_CLIENT_SECRET }) });
}
const after = await request();
for (const [key, value] of Object.entries(expected)) assert.equal(after[key], value, `Unexpected ${key}.`);
for (const key of ["site_url", "uri_allow_list", "hook_before_user_created_enabled", "hook_before_user_created_uri", "mailer_allow_unverified_email_sign_ins", "external_email_enabled"])
  assert.equal(after[key], before[key], `${key} changed unexpectedly.`);
console.log("PASS: Teamo hosted Microsoft provider configured for KMUTT; existing email settings and signup hook preserved. No secrets printed.");
