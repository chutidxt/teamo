// Supabase Management API only. Never reads, changes or exports the local database.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { parseEnv } from "node:util";

const root = new URL("../", import.meta.url);
export const siteUrl = "https://teamo.chutidxt.com";

export function hostedAuthSettings(env) {
  const user = env.GMAIL_USER?.trim();
  const pass = env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");
  assert.ok(user && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user), "GMAIL_USER is missing or invalid.");
  assert.ok(pass && /^[A-Za-z]{16}$/.test(pass), "Fill a 16-letter GMAIL_APP_PASSWORD in .env.smtp.");
  return {
    site_url: siteUrl,
    uri_allow_list: `${siteUrl}/auth/callback,${siteUrl}/auth/callback?next=/reset-password`,
    disable_signup: false,
    external_email_enabled: true,
    external_anonymous_users_enabled: false,
    mailer_autoconfirm: false,
    mailer_allow_unverified_email_sign_ins: false,
    password_min_length: 8,
    hook_before_user_created_enabled: true,
    hook_before_user_created_uri: "pg-functions://postgres/public/hook_restrict_signup_domain",
    hook_send_email_enabled: false,
    smtp_host: "smtp.gmail.com",
    smtp_port: "465",
    smtp_user: user,
    smtp_pass: pass,
    smtp_admin_email: user,
    smtp_sender_name: "Teamo",
    smtp_max_frequency: 60,
    mailer_subjects_confirmation: "Confirm your Teamo email",
    mailer_templates_confirmation_content: readFileSync(new URL("supabase/templates/confirmation.html", root), "utf8"),
    mailer_subjects_recovery: "Reset your Teamo password",
    mailer_templates_recovery_content: readFileSync(new URL("supabase/templates/recovery.html", root), "utf8"),
  };
}

function privateEnv(name) {
  const file = new URL(name, root);
  return existsSync(file) ? parseEnv(readFileSync(file, "utf8")) : {};
}

async function main() {
  assert.ok(process.argv.length <= 3 && ["--plan", "--check", "--apply"].includes(process.argv[2] ?? "--plan"),
    "Use --plan (offline), --check (read-only) or --apply.");
  const mode = process.argv[2] ?? "--plan";
  const env = { ...privateEnv(".env.smtp"), ...privateEnv(".env.deploy"), ...process.env };
  const settings = hostedAuthSettings(env);
  if (mode === "--plan") {
    console.log(`Target: ${siteUrl}; Gmail SMTP; email confirmation required; KMUTT database hook; scanner-safe templates.`);
    console.log(`Supabase project ref: ${/^[a-z]{20}$/.test(env.SUPABASE_PROJECT_REF ?? "") ? "configured" : "missing"}. Management token: ${env.SUPABASE_ACCESS_TOKEN ? "configured" : "missing"}.`);
    console.log("Offline plan only. No services or data changed; no credentials printed.");
    return;
  }
  assert.ok(/^[a-z]{20}$/.test(env.SUPABASE_PROJECT_REF ?? ""), "Set SUPABASE_PROJECT_REF in private .env.deploy.");
  assert.ok(env.SUPABASE_ACCESS_TOKEN?.trim(), "Set SUPABASE_ACCESS_TOKEN in private .env.deploy.");
  const api = `https://api.supabase.com/v1/projects/${env.SUPABASE_PROJECT_REF}`;
  async function request(suffix, options = {}) {
    const response = await fetch(api + suffix, {
      ...options,
      headers: { Authorization: `Bearer ${env.SUPABASE_ACCESS_TOKEN}`, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(30_000),
    });
    // Provider responses can contain credentials. Never echo them.
    assert.ok(response.ok, `Supabase ${options.method ?? "GET"} ${suffix} failed (HTTP ${response.status}); response withheld.`);
    return response.json();
  }
  if (mode === "--apply") {
    const [schema] = await request("/database/query", {
      method: "POST",
      body: JSON.stringify({ query: "select to_regprocedure('public.hook_restrict_signup_domain(jsonb)') is not null as hook_exists, count(*) = 10 and bool_and(c.relrowsecurity) as tables_ready from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r'", read_only: true }),
    });
    assert.ok(schema?.hook_exists && schema?.tables_ready, "Apply the repository migrations to the selected cloud project first (10 public tables with RLS and the signup hook are required).");
    await request("/config/auth", { method: "PATCH", body: JSON.stringify(settings) });
  }
  const actual = await request("/config/auth");
  const mismatches = Object.keys(settings).filter(key => key !== "smtp_pass" && actual[key] !== settings[key]);
  assert.ok(!mismatches.length, `Hosted Auth settings differ: ${mismatches.join(", ")}.`);
  console.log(`PASS: Hosted Auth matches ${siteUrl}; Gmail, confirmation, domain hook and both templates verified. SMTP password is not exposed or compared to masked API output.`);
  console.log("This checks configuration; a real signup and Outlook confirmation are still required to prove delivery.");
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main().catch(error => {
    // Only locally generated assertion messages are safe to display.
    console.error(error?.code === "ERR_ASSERTION" ? error.message : "Hosted Auth setup failed. Check connectivity and credentials; provider output withheld.");
    process.exitCode = 1;
  });
}
