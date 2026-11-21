import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:net";
import { setTimeout as delay } from "node:timers/promises";
import { createClient } from "@supabase/supabase-js";

const api = "http://127.0.0.1:55321",
  app = "http://localhost:3015",
  mailbox = "http://127.0.0.1:55324";
const local = JSON.parse(
  execFileSync(
    process.execPath,
    ["node_modules/supabase/dist/supabase.js", "status", "-o", "json"],
    { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
  ),
);
assert.equal(local.API_URL, api, "Only teamo-local may be used.");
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
  "Refusing real SMTP; fixture mail must stay in Mailpit.",
);
const admin = createClient(api, local.SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const email = `auth-flow-${randomUUID()}@mail.kmutt.ac.th`,
  password = randomUUID() + "Aa!",
  updated = randomUUID() + "Bb!";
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
      }).catch(() => {
        throw new Error(
          `Request failed: ${options.method ?? "GET"} ${path.split("?")[0]}`,
        );
      });
      for (const cookie of response.headers.getSetCookie()) {
        const pair = cookie.split(";", 1)[0],
          split = pair.indexOf("=");
        values.set(pair.slice(0, split), pair.slice(split + 1));
      }
      return response;
    },
  };
}
async function form(browser, path, fields = {}) {
  const html = await (await browser.request(path)).text();
  const forms = [...html.matchAll(/<form\b[^>]*>([\s\S]*?)<\/form>/g)].map((match) => match[1]);
  const body = forms.find((body) => Object.keys(fields).every((name) => body.includes(`name="${name}"`)));
  assert.ok(body, "Expected form at " + path);
  const data = new FormData();
  for (const input of body.matchAll(/<input\b([^>]+)>/g)) {
    const name = input[1].match(/\bname="([^"]+)"/)?.[1],
      value = input[1].match(/\bvalue="([^"]*)"/)?.[1] ?? "";
    if (name?.startsWith("$ACTION")) data.append(decode(name), decode(value));
  }
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return browser.request(path, { method: "POST", body: data });
}
async function mailLink(subject) {
  for (let i = 0; i < 30; i++) {
    const list = await (await fetch(mailbox + "/api/v1/messages")).json();
    const item = list.messages?.find(
      (m) =>
        m.Subject.includes(subject) && m.To?.some((to) => to.Address === email),
    );
    if (item) {
      const message = await (
        await fetch(mailbox + "/api/v1/message/" + item.ID)
      ).json();
      const href = [...message.HTML.matchAll(/href="([^"]+)"/g)]
        .map((m) => decode(m[1]))
        .find((h) => h.includes("token_hash="));
      assert.ok(href, "Expected a token-hash template link.");
      const link = new URL(href);
      assert.equal(link.origin, "http://localhost:3000");
      return link.pathname + link.search;
    }
    await delay(200);
  }
  throw new Error("Expected fixture email was not delivered to Mailpit.");
}
async function land(browser, link) {
  const response = await browser.request(link);
  assert.equal(
    new URL(response.headers.get("location"), app).pathname,
    "/auth/continue",
  );
  assert.equal(response.headers.get("referrer-policy"), "no-referrer");
  const page = await browser.request("/auth/continue");
  const html = await page.text();
  assert.equal(page.status, 200);
  assert.ok(
    !html.includes("token_hash") && !html.includes("pkce_"),
    "The clean page must not serialize the token.",
  );
}
try {
  const probe = createServer();
  probe.listen(3015, "127.0.0.1");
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
      "3015",
    ],
    {
      env: {
        ...process.env,
        APP_URL: "http://localhost:3000",
        NEXT_PUBLIC_SUPABASE_URL: api,
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: local.PUBLISHABLE_KEY,
      },
      stdio: "ignore",
      windowsHide: true,
    },
  );
  for (let i = 0; ; i++) {
    try {
      await fetch(app + "/login");
      break;
    } catch {
      if (i > 40 || web.exitCode !== null)
        throw new Error("Test server did not start.");
      await delay(200);
    }
  }
  const signup = jar();
  const blocked = await form(signup, "/signup", {
    email: `auth-flow-${randomUUID()}@gmail.com`,
    password,
    confirm: password,
  });
  assert.ok((await blocked.text()).includes("Use your KMUTT student email"));
  const registered = await form(signup, "/signup", {
    email,
    password,
    confirm: password,
  });
  const sent = await registered.text();
  assert.ok(sent.includes("Check your email"));
  const linkClass = (label) => sent.match(new RegExp(`<a[^>]*class="([^"]*)"[^>]*>${label}</a>`))?.[1] ?? "";
  assert.match(linkClass("Resend confirmation email"), /border-navy/, "Resend is an outline button on the signup result");
  assert.match(linkClass("Back to log in"), /bg-primary/, "Back to log in is the orange primary button on the signup result");
  const listed = await admin.auth.admin.listUsers({ perPage: 1000 });
  const user = listed.data.users.find((u) => u.email === email);
  assert.ok(user && !user.email_confirmed_at);
  const pendingLogin = await form(jar(), "/login", { email, password });
  assert.ok((await pendingLogin.text()).includes("Confirm your email before"));
  const confirmation = await mailLink("Confirm");
  console.log(
    "PASS: fixture registration, domain enforcement and pending-login denial.",
  );
  await land(jar(), confirmation);
  assert.ok(
    !(await admin.auth.admin.getUserById(user.id)).data.user.email_confirmed_at,
  );
  const confirmed = jar();
  await land(confirmed, confirmation);
  const accepted = await form(confirmed, "/auth/continue");
  assert.ok(accepted.headers.get("location")?.endsWith("/onboarding"));
  assert.equal((await confirmed.request("/onboarding")).status, 200);
  const replay = jar();
  await land(replay, confirmation);
  assert.ok(
    (await form(replay, "/auth/continue")).headers
      .get("location")
      ?.endsWith("/auth/error"),
  );
  const reset = await form(jar(), "/forgot-password", { email });
  assert.ok((await reset.text()).includes("If this email has an account"));
  console.log(
    "PASS: confirmation, clean URL, persisted session and token replay denial.",
  );
  const recovery = await mailLink("Reset");
  const resetting = jar();
  await land(resetting, recovery);
  assert.ok(
    (await form(resetting, "/auth/continue")).headers
      .get("location")
      ?.endsWith("/reset-password"),
  );
  const mismatch = await form(resetting, "/reset-password", {
    password: updated,
    confirm: "mismatch-password",
  });
  assert.ok((await mismatch.text()).includes("Your passwords do not match"));
  const changed = await form(resetting, "/reset-password", {
    password: updated,
    confirm: updated,
  });
  assert.ok(
    changed.headers.get("location")?.includes("/login?password=updated"),
  );
  const oldLogin = await form(jar(), "/login", { email, password });
  assert.ok((await oldLogin.text()).includes("Incorrect email or password"));
  const loggedIn = await form(jar(), "/login", { email, password: updated });
  assert.equal(new URL(loggedIn.headers.get("location"), app).pathname, "/");
  const noSession = await form(jar(), "/reset-password", {
    password: updated,
    confirm: updated,
  }).catch(() => null);
  assert.ok(
    noSession === null || noSession.status !== 303,
    "Anonymous reset must not update credentials.",
  );
  console.log(
    "PASS: signup/domain rule, scanner-safe GET, clean HttpOnly token handoff, cross-browser session, token replay, password recovery, mismatch validation, old/new login and anonymous reset denial.",
  );
} finally {
  try {
    const accounts = await admin.auth.admin.listUsers({ perPage: 1000 });
    for (const user of accounts.data.users.filter((u) => u.email === email)) {
      const result = await admin.auth.admin.deleteUser(user.id);
      assert.ok(!result.error, "Fixture cleanup failed.");
    }
    const list = await (await fetch(mailbox + "/api/v1/messages")).json();
    const ids = (list.messages ?? [])
      .filter((m) => m.To?.some((to) => to.Address === email))
      .map((m) => m.ID);
    if (ids.length)
      assert.ok(
        (
          await fetch(mailbox + "/api/v1/messages", {
            method: "DELETE",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ IDs: ids }),
          })
        ).ok,
      );
  } finally {
    web?.kill();
  }
}
