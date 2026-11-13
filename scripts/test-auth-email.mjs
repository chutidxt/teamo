import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:net";
import { setTimeout as delay } from "node:timers/promises";
import { createClient } from "@supabase/supabase-js";
import { authOrigin, verificationToken } from "../src/lib/auth-urls.ts";

const api = "http://127.0.0.1:55321";
const app = "http://localhost:3014";
const mailbox = "http://127.0.0.1:55324";
const local = JSON.parse(
  execFileSync(
    process.execPath,
    ["node_modules/supabase/dist/supabase.js", "status", "-o", "json"],
    {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    },
  ),
);
assert.equal(
  local.API_URL,
  api,
  "Only the existing teamo-local stack may be used.",
);
// Refuse to run against SMTP: fixtures must never send real messages.
const env = JSON.parse(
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
  env.includes("GOTRUE_SMTP_HOST=supabase_inbucket_teamo-local"),
  "This check requires Mailpit, never real SMTP.",
);
assert.ok(
  !env.includes("GOTRUE_MAILER_AUTOCONFIRM=true"),
  "Email confirmation must be enabled.",
);

const admin = createClient(api, local.SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const client = () =>
  createClient(api, local.PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
const run = randomUUID().slice(0, 8);
const email = `teamo-auth-${run}@kmutt.ac.th`;
const legacyEmail = `teamo-auth-legacy-${run}@kmutt.ac.th`;
const password = `${randomUUID()}Aa!`;
const created = [];
const mailIds = [];
let web;
const decode = (s) =>
  s
    .replaceAll("&quot;", '"')
    .replaceAll("&#x27;", "'")
    .replaceAll("&amp;", "&");

function jar() {
  const values = new Map();
  return {
    async request(path, options = {}) {
      const response = await fetch(app + path, {
        ...options,
        headers: {
          origin: app,
          cookie: [...values].map(([k, v]) => `${k}=${v}`).join("; "),
          ...options.headers,
        },
        redirect: "manual",
        signal: AbortSignal.timeout(15_000),
      });
      for (const item of response.headers.getSetCookie()) {
        const pair = item.split(";", 1)[0];
        const split = pair.indexOf("=");
        values.set(pair.slice(0, split), pair.slice(split + 1));
      }
      return response;
    },
  };
}

async function form(browser, path, fields = {}) {
  const page = await browser.request(path);
  const html = await page.text();
  const body = html.match(/<form\b[^>]*>([\s\S]*?)<\/form>/)?.[1];
  assert.ok(body, `Expected a server-rendered form at ${path}.`);
  const data = new FormData();
  for (const input of body.matchAll(/<input\b([^>]+)>/g)) {
    const name = input[1].match(/\bname="([^"]+)"/)?.[1];
    const value = input[1].match(/\bvalue="([^"]*)"/)?.[1] ?? "";
    if (name?.startsWith("$ACTION")) data.append(decode(name), decode(value));
  }
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return browser.request(path, { method: "POST", body: data });
}

try {
  assert.equal(authOrigin("https://teamo.example"), "https://teamo.example");
  for (const url of [
    "http://evil.example",
    "https://user:pass@example.com",
    "https://example.com/path",
    "https://example.com/?next=evil",
    "javascript:alert(1)",
  ]) {
    assert.throws(
      () => authOrigin(url),
      undefined,
      "Reject untrusted email-link origins.",
    );
  }
  assert.ok(verificationToken("a".repeat(64)));
  assert.ok(!verificationToken("../token"));
  const probe = createServer();
  probe.listen(3014, "127.0.0.1");
  await once(probe, "listening");
  await new Promise((resolve) => probe.close(resolve));
  web = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "start",
      "--hostname",
      "127.0.0.1",
      "--port",
      "3014",
    ],
    {
      env: {
        ...process.env,
        APP_URL: "http://localhost:3002",
        AUTH_EMAIL_DELIVERY: "mailpit",
        NEXT_PUBLIC_SUPABASE_URL: api,
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: local.PUBLISHABLE_KEY,
      },
      stdio: "ignore",
      windowsHide: true,
    },
  );
  for (let n = 0; ; n++) {
    try {
      await fetch(app + "/login");
      break;
    } catch {
      if (n > 40 || web.exitCode !== null)
        throw new Error("Test web server did not start.");
      await delay(200);
    }
  }
  const signingUp = jar();
  const blocked = await form(signingUp, "/signup", {
    email: `teamo-auth-${run}@gmail.com`,
    password,
    confirm: password,
  });
  assert.ok(
    (await blocked.text()).includes("Use your KMUTT university email"),
    "Gmail recipients must be rejected by the Auth domain hook.",
  );
  const registered = await form(signingUp, "/signup", {
    email,
    password,
    confirm: password,
  });
  assert.ok(
    registered.headers.get("location")?.includes("/auth/verify"),
    "Registration should lead to the inbox screen.",
  );
  const accounts = await admin.auth.admin.listUsers({ perPage: 1000 });
  const user = accounts.data.users.find((u) => u.email === email);
  assert.ok(user, "Registration must create an unconfirmed Auth account.");
  created.push(user.id);
  assert.ok(!user.email_confirmed_at, "Account must not be auto-confirmed.");
  assert.ok(
    (await client().auth.signInWithPassword({ email, password })).error,
    "Login before confirmation must fail.",
  );
  const pendingLogin = await form(jar(), "/login", { email, password });
  assert.ok(pendingLogin.headers.get("location")?.endsWith("/auth/verify"), "An unconfirmed login should return to the inbox screen.");
  const inbox = await signingUp.request("/auth/verify");
  assert.ok((await inbox.text()).includes("Local email testing"));
  const resend = await form(signingUp, "/auth/verify", { email });
  const resendHtml = await resend.text();
  assert.ok(
    resendHtml.includes("new email has been requested") ||
      resendHtml.includes("Please wait a minute"),
    "Resend must provide safe success or provider cooldown feedback.",
  );

  let mail;
  for (let n = 0; n < 30; n++) {
    const list = await (await fetch(mailbox + "/api/v1/messages")).json();
    const item = list.messages?.find((m) =>
      m.To?.some((to) => to.Address === email),
    );
    if (item) {
      mailIds.push(item.ID);
      mail = await (await fetch(mailbox + "/api/v1/message/" + item.ID)).json();
      break;
    }
    await delay(200);
  }
  assert.ok(mail, "Confirmation email must reach Mailpit.");
  const href = [...mail.HTML.matchAll(/href="([^"]+)"/g)]
    .map((m) => decode(m[1]))
    .find((href) => href.includes("token_hash="));
  assert.ok(
    href,
    "Install the branch confirmation template and restart teamo-local.",
  );
  const url = new URL(href);
  assert.equal(url.origin, "http://localhost:3002");
  assert.equal(url.pathname, "/auth/callback");
  const path = url.pathname + url.search;
  async function land(browser) {
    const one = await browser.request(path);
    const two = await browser.request(
      new URL(one.headers.get("location"), app).pathname +
        new URL(one.headers.get("location"), app).search,
    );
    assert.ok(
      two.headers.get("location")?.endsWith("/auth/confirm-email"),
      "Email must land on the explicit confirmation screen.",
    );
  }
  await land(jar()); // Email scanner prefetch: GET cannot use the token.
  assert.ok(
    !(await admin.auth.admin.getUserById(user.id)).data.user.email_confirmed_at,
  );
  const freshBrowser = jar();
  await land(freshBrowser);
  const confirmed = await form(freshBrowser, "/auth/confirm-email");
  assert.ok(
    confirmed.headers.get("location")?.endsWith("/onboarding"),
    "Confirmation in a different browser must create a session.",
  );
  assert.ok(
    (await admin.auth.admin.getUserById(user.id)).data.user.email_confirmed_at,
  );
  const onboarding = await freshBrowser.request("/onboarding");
  assert.equal(onboarding.status, 200, "The confirmation response must persist a usable session cookie.");
  assert.ok((await onboarding.text()).includes("Complete your profile"));
  assert.ok(
    !(await client().auth.signInWithPassword({ email, password })).error,
    "Password login should work after confirmation.",
  );
  const confirmedLogin = await form(jar(), "/login", { email, password });
  assert.equal(new URL(confirmedLogin.headers.get("location"), app).pathname, "/", "Confirmed accounts must log in through the actual login action.");
  const reused = jar();
  await land(reused);
  const expired = await form(reused, "/auth/confirm-email");
  assert.ok(
    expired.headers.get("location")?.endsWith("/auth/verification-error"),
    "Used tokens must fail safely.",
  );
  const malformed = await jar().request(
    "/auth/confirm?token_hash=invalid&type=email",
  );
  assert.ok(
    malformed.headers.get("location")?.endsWith("/auth/verification-error"),
  );
  const legacy = await client().auth.signUp({ email: legacyEmail, password, options: { emailRedirectTo: "http://localhost:3000/auth/callback" } });
  assert.ok(!legacy.error && legacy.data.user, "The template must still send mail for older clients without template metadata.");
  created.push(legacy.data.user.id);
  const legacyList = await (await fetch(mailbox + "/api/v1/messages")).json();
  const legacyItem = legacyList.messages.find(m => m.To?.some(to => to.Address === legacyEmail));
  assert.ok(legacyItem, "Legacy confirmation email should reach Mailpit.");
  const legacyMail = await (await fetch(mailbox + "/api/v1/message/" + legacyItem.ID)).json();
  assert.ok(legacyMail.HTML.includes("/auth/v1/verify"), "Old clients keep the Supabase ConfirmationURL flow.");
  console.log(
    "PASS: domain restriction, real signup email, resend/cooldown feedback, unconfirmed login denial, scanner-safe GET, cross-browser verification, session, password login, reused/malformed links, trusted origin validation.",
  );
} finally {
  // Only remove fixtures allocated by this test. Preserve everyone else's data/mail.
  const accounts = await admin.auth.admin.listUsers({ perPage: 1000 });
  const owned = accounts.data.users
    .filter((u) => [email, legacyEmail].includes(u.email))
    .map((u) => u.id);
  for (const id of new Set([...created, ...owned]))
    await admin.auth.admin.deleteUser(id);
  const remainingMail = await (
    await fetch(mailbox + "/api/v1/messages")
  ).json();
  for (const m of remainingMail.messages ?? [])
    if (m.To?.some((to) => [email, legacyEmail].includes(to.Address))) mailIds.push(m.ID);
  if (mailIds.length)
    await fetch(mailbox + "/api/v1/messages", {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ IDs: mailIds }),
    });
  web?.kill();
}
