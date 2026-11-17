import assert from "node:assert/strict";
import { hostedAuthSettings, siteUrl } from "./configure-hosted-auth.mjs";

const settings = hostedAuthSettings({ GMAIL_USER: "demo@gmail.com", GMAIL_APP_PASSWORD: "abcd efgh ijkl mnop" });
assert.equal(settings.site_url, "https://teamo.chutidxt.com");
assert.equal(settings.smtp_pass, "abcdefghijklmnop");
assert.equal(settings.smtp_user, settings.smtp_admin_email);
assert.equal(settings.smtp_host, "smtp.gmail.com");
assert.equal(settings.mailer_autoconfirm, false);
assert.equal(settings.external_anonymous_users_enabled, false);
assert.equal(settings.hook_before_user_created_enabled, true);
assert.equal(settings.hook_send_email_enabled, false);
assert.equal(settings.password_min_length, 8);
for (const uri of settings.uri_allow_list.split(",")) {
  assert.equal(new URL(uri).origin, siteUrl);
  assert.ok(!uri.includes("*") && !uri.includes("localhost"));
}
for (const kind of ["confirmation", "recovery"]) {
  const template = settings[`mailer_templates_${kind}_content`];
  assert.ok(template.includes("/auth/confirm?token_hash={{ .TokenHash }}"));
  assert.ok(template.includes(`type=${kind === "confirmation" ? "signup" : "recovery"}`));
  assert.ok(!template.includes(".ConfirmationURL"));
}
for (const env of [{}, { GMAIL_USER: "demo@gmail.com", GMAIL_APP_PASSWORD: "short" }, { GMAIL_USER: "invalid", GMAIL_APP_PASSWORD: "abcdefghijklmnop" }]) {
  assert.throws(() => hostedAuthSettings(env));
}
console.log("PASS: hosted origin/redirects, Gmail password normalization, confirmation requirement, domain hook and scanner-safe signup/recovery templates.");
