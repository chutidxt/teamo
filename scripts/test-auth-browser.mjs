// Opt-in integration test: local teamo-local only. Creates fictional test accounts.
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const root = process.cwd();
const localEnv = fs.readFileSync(path.join(root, ".env.local"), "utf8");
const configuredUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  localEnv.match(/^NEXT_PUBLIC_SUPABASE_URL=(.*)$/m)?.[1]?.trim();
assert.ok(
  ["http://127.0.0.1:55321", "http://localhost:55321"].includes(configuredUrl),
  "Browser integration tests require teamo-local; refusing remote Supabase",
);
const { execFileSync } = require("node:child_process");
const authEnv = JSON.parse(
  execFileSync(
    "docker",
    [
      "inspect",
      "supabase_auth_teamo-local",
      "--format",
      "{{json .Config.Env}}",
    ],
    { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
  ),
);
assert.ok(
  authEnv.includes("GOTRUE_SMTP_HOST=supabase_inbucket_teamo-local"),
  "Refusing real SMTP: this test requires Mailpit.",
);
const local = JSON.parse(
  execFileSync(
    process.execPath,
    ["node_modules/supabase/dist/supabase.js", "status", "-o", "json"],
    { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
  ),
);
assert.equal(local.API_URL, "http://127.0.0.1:55321");
const { createClient } = require("@supabase/supabase-js");
const admin = createClient(local.API_URL, local.SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const { chromium } = require(path.join(root, "node_modules/playwright"));
(async () => {
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  const ctx = await browser.newContext();
  const p = await ctx.newPage();
  p.on("dialog", dialog => dialog.accept());
  const email = `auth-qa-${Date.now()}@mail.kmutt.ac.th`,
    password = "Teamo-test-original-42!",
    updated = "Teamo-test-updated-43!";
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const check = async (text) => {
    await p
      .getByText(text, { exact: false })
      .first()
      .waitFor({ timeout: 20000 });
  };
  const submit = async () => {
    await p.locator("button[type=submit]").filter({ hasNotText: /Microsoft/ }).click();
  };
  async function mail(kind) {
    for (let i = 0; i < 30; i++) {
      const list = await fetch("http://127.0.0.1:55324/api/v1/messages").then(
        (r) => r.json(),
      );
      const m = list.messages.find(
        (m) =>
          m.To?.some((t) => t.Address === email) && m.Subject.includes(kind),
      );
      if (m) {
        const detail = await fetch(
          "http://127.0.0.1:55324/api/v1/message/" + m.ID,
        ).then((r) => r.json());
        const match = detail.HTML.match(
          /href="(http[^" ]+\/auth\/confirm\?[^" ]+)"/,
        );
        if (match) return match[1].replaceAll("&amp;", "&");
      }
      await wait(500);
    }
    throw Error("Expected email was not delivered locally");
  }
  try {
    await p.goto("http://localhost:3000/signup");
    await p.locator("#email").fill("auth-qa-" + Date.now() + "@example.com");
    await p.locator("#password").fill(password);
    await p.locator("#confirm").fill(password);
    await submit();
    await check("Use your KMUTT student email");
    assert.equal(await p.locator("#password").inputValue(), password);
    assert.equal(await p.locator("#confirm").inputValue(), password);
    assert.ok((await p.locator("#email").inputValue()).endsWith("@example.com"));
    console.log("PASS signup fields preserved after server rejection");
    console.log("PASS database domain hook");
    await p.goto(
      "http://localhost:3000/auth/confirm?type=signup&token_hash=bad",
    );
    await p.waitForURL("**/auth/error");
    console.log("PASS malformed link");
    await p.goto("http://localhost:3000/signup");
    await p.locator("#email").fill(email);
    await p.locator("#password").fill(password);
    await p.locator("#confirm").fill(password);
    await submit();
    await check("Check your email");
    console.log("PASS signup");
    const originalLink = await mail("Confirm");
    await p.goto("http://localhost:3000/verify-email");
    await p.locator("#email").fill(email);
    await submit();
    await check("Too many attempts");
    console.log("PASS resend cooldown");
    // Expire only this test's new fictional account. Never alter existing users.
    assert.match(email, /^auth-qa-[0-9]+@mail\.kmutt\.ac\.th$/);
    require("node:child_process").execFileSync(
      "docker",
      [
        "exec",
        "supabase_db_teamo-local",
        "psql",
        "-U",
        "postgres",
        "-d",
        "postgres",
        "-c",
        "update auth.users set confirmation_sent_at = now() - interval '2 hours' where email = '" +
          email +
          "' and email_confirmed_at is null",
      ],
      { stdio: "pipe" },
    );
    await p.goto(originalLink);
    await p.getByRole("button", { name: "Continue", exact: true }).click();
    await p.waitForURL("**/auth/error");
    console.log("PASS expired confirmation rejected");
    await p.goto("http://localhost:3000/verify-email");
    await p.locator("#email").fill(email);
    await submit();
    await check("If this account is waiting for confirmation");
    console.log("PASS resend confirmation");
    const link = await mail("Confirm");
    assert.notEqual(link, originalLink);
    await p.goto(originalLink);
    await p.getByRole("button", { name: "Continue", exact: true }).click();
    await p.waitForURL("**/auth/error");
    console.log("PASS superseded confirmation link rejected");
    await p.goto("http://localhost:3000/login");
    await p.locator("#email").fill(email);
    await p.locator("#password").fill(password);
    await submit();
    await check("Confirm your email before");
    assert.equal(await p.locator("#email").inputValue(), email);
    assert.equal(await p.locator("#password").inputValue(), password);
    console.log("PASS unconfirmed login denied");
    const other = await browser.newContext();
    const q = await other.newPage();
    await q.goto(link);
    await q.getByRole("heading", { name: "Confirm your email" }).waitFor();
    await q.reload();
    await q.getByRole("heading", { name: "Confirm your email" }).waitFor();
    await q.getByRole("button", { name: "Continue", exact: true }).click();
    await q.waitForURL("**/onboarding");
    console.log(
      "PASS confirmation in different browser, scanner GET/reload does not consume token",
    );
    await p.goto(link);
    await p.getByRole("button", { name: "Continue", exact: true }).click();
    await p.waitForURL("**/auth/error");
    console.log("PASS consumed token rejected");
    await other.close();
    await p.goto("http://localhost:3000/login");
    await p.locator("#email").fill(email);
    await p.locator("#password").fill(password);
    await submit();
    await p.waitForURL("**/onboarding");
    console.log("PASS confirmed login and missing-profile redirect");
    await ctx.clearCookies();
    await p.goto("http://localhost:3000/");
    await p.waitForURL("**/login");
    console.log("PASS protected route");
    await p.goto("http://localhost:3000/reset-password");
    await check("Open a valid password reset link");
    console.log("PASS anonymous reset denied");
    await p.goto("http://localhost:3000/forgot-password");
    await p.locator("#email").fill(email);
    await submit();
    await check("If this email has an account");
    const recovery = await mail("Reset");
    await p.goto(recovery);
    await p.getByRole("button", { name: "Continue", exact: true }).click();
    await p.waitForURL("**/reset-password");
    await p.locator("#password").fill(updated);
    await p.locator("#confirm").fill("mismatch-password");
    await submit();
    await check("Your passwords do not match");
    await p.locator("#password").fill(updated);
    await p.locator("#confirm").fill(updated);
    await submit();
    await p.waitForURL("**/login?password=updated");
    console.log("PASS recovery, mismatch validation and reset signout");
    await p.locator("#email").fill(email);
    await p.locator("#password").fill(password);
    await submit();
    await check("email or password is incorrect");
    await p.locator("#email").fill(email);
    await p.locator("#password").fill(updated);
    await submit();
    await p.waitForURL("**/onboarding");
    console.log("PASS old password denied, new password accepted");
    // Route prefetches must not clear the session while onboarding is incomplete.
    await ctx.request.get("http://localhost:3000/signup", {
      headers: { rsc: "1", "next-router-prefetch": "1" },
      maxRedirects: 0,
    });
    await p.reload();
    await p.waitForURL("**/onboarding");
    await p.locator("#first_name").fill("Auth");
    await p.locator("#last_name").fill("QA");
    await p.locator("#student_id").fill(String(Date.now()).slice(-11));
    await p.locator("#department_id").click();
    await p.getByRole("option").first().click();
    await submit();
    await p.waitForURL("**/onboarding/skills");
    await p.locator("#skill").click();
    await p.getByRole("option").first().click();
    await p.locator("#level").click();
    await p.getByRole("option", { name: "Beginner", exact: true }).click();
    await p.getByRole("button", { name: "Add", exact: true }).click();
    await submit();
    await p.waitForURL("http://localhost:3000/");
    await p.goto("http://localhost:3000/account");
    await p.getByRole("button", { name: "Log out", exact: true }).click();
    await p.waitForURL("**/login");
    await p.goto("http://localhost:3000/account");
    await p.waitForURL("**/login");
    console.log("PASS profile, skills, real logout and protected account");
    await ctx.clearCookies();
    await p.goto(recovery);
    await p.getByRole("button", { name: "Continue", exact: true }).click();
    await p.waitForURL("**/auth/error");
    console.log("PASS recovery replay denied");
    for (const width of [375, 768, 1280]) {
      await p.setViewportSize({ width, height: 900 });
      for (const route of [
        "/login",
        "/signup",
        "/verify-email",
        "/forgot-password",
        "/reset-password",
        "/auth/error",
      ]) {
        await p.goto("http://localhost:3000" + route);
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          "Overflow " + route + " " + width,
        );
      }
    }
    console.log("PASS auth layouts at 375, 768, 1280");
    await p.goto("http://localhost:3000/forgot-password");
    await p
      .locator("#email")
      .fill("missing-" + Date.now() + "@mail.kmutt.ac.th");
    await submit();
    await check("If this email has an account");
    console.log("PASS unknown reset neutral response");
    await p.screenshot({
      path: process.env.TEMP + "/teamo-forgot-password.png",
      fullPage: true,
    });
  } finally {
    try {
      const { data, error } = await admin.auth.admin.listUsers({
        perPage: 1000,
      });
      if (error)
        throw new Error("Could not inspect this run's fixture for cleanup.");
      for (const user of data.users.filter((user) => user.email === email)) {
        const removed = await admin.auth.admin.deleteUser(user.id);
        if (removed.error)
          throw new Error("Could not remove this run's Auth fixture.");
      }
      const messages = await (
        await fetch("http://127.0.0.1:55324/api/v1/messages")
      ).json();
      const ids = messages.messages
        .filter((m) => m.To?.some((to) => to.Address === email))
        .map((m) => m.ID);
      if (ids.length) {
        const removed = await fetch("http://127.0.0.1:55324/api/v1/messages", {
          method: "DELETE",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ IDs: ids }),
        });
        assert.ok(removed.ok, "Could not remove this run's email fixtures.");
      }
    } finally {
      await browser.close();
    }
  }
})().catch((e) => {
  console.error(
    e.message.replace(/token_hash=[^&\s"']+/g, "token_hash=[redacted]"),
  );
  process.exitCode = 1;
});
