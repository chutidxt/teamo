// Read-only local integration check. No external login, accounts or mail.
import assert from "node:assert/strict";

const app = process.env.MICROSOFT_TEST_APP_URL ?? "http://localhost:3017";
assert.ok(/^http:\/\/localhost:\d+$/.test(app), "Only a local web server may be tested.");
async function request(path, options = {}) {
  return fetch(app + path, {
    ...options,
    headers: { origin: app, ...options.headers },
    redirect: "manual",
    signal: AbortSignal.timeout(15_000),
  });
}
const html = await (await request("/login")).text();
const form = [...html.matchAll(/<form\b[^>]*>([\s\S]*?)<\/form>/g)]
  .map((match) => match[1]).find((body) => body.includes("Continue with Microsoft"));
assert.ok(form, "Microsoft form must be present on /login.");
assert.ok(html.includes("@kmutt.ac.th") && html.includes("@mail.kmutt.ac.th"), "Both KMUTT domains must be shown on /login.");
const signupHtml = await (await request("/signup")).text();
const signupForm = [...signupHtml.matchAll(/<form\b[^>]*>([\s\S]*?)<\/form>/g)]
  .map((match) => match[1]).find((body) => body.includes("Continue with Microsoft"));
assert.ok(signupForm, "Microsoft form must be present on /signup.");
assert.ok(signupHtml.includes("@kmutt.ac.th") && signupHtml.includes("@mail.kmutt.ac.th"), "Both KMUTT domains must be shown on /signup.");
const decode = (value) => value.replaceAll("&quot;", '"').replaceAll("&#x27;", "'").replaceAll("&amp;", "&");
const data = new FormData();
for (const input of form.matchAll(/<input\b([^>]+)>/g)) {
  const name = input[1].match(/\bname="([^"]+)"/)?.[1];
  const value = input[1].match(/\bvalue="([^"]*)"/)?.[1] ?? "";
  if (name?.startsWith("$ACTION")) data.append(decode(name), decode(value));
}
const oauth = await request("/login", { method: "POST", body: data });
assert.equal(oauth.status, 303);
const authorize = new URL(oauth.headers.get("location"));
assert.equal(authorize.origin, "http://127.0.0.1:55321", "Must target teamo-local; never follow the external redirect.");
assert.equal(authorize.pathname, "/auth/v1/authorize");
assert.equal(authorize.searchParams.get("provider"), "azure");
assert.equal(authorize.searchParams.get("scopes"), "email");
assert.equal(authorize.searchParams.get("redirect_to"), "http://localhost:3000/auth/callback");
assert.equal(authorize.searchParams.get("code_challenge_method"), "s256");
assert.ok(authorize.searchParams.get("code_challenge"));
assert.ok(oauth.headers.getSetCookie().some((cookie) => cookie.split("=", 1)[0].endsWith("-code-verifier")), "PKCE verifier cookie must reach the browser.");
const canceled = await request("/auth/callback?error=access_denied&error_description=PRIVATE_PROVIDER_DETAILS");
assert.equal(canceled.status, 307);
const destination = new URL(canceled.headers.get("location"));
assert.equal(destination.origin, app);
assert.equal(destination.pathname + destination.search, "/login?microsoft=failed");
const canceledPage = await (await request("/login?microsoft=failed")).text();
assert.ok(canceledPage.includes("Microsoft sign-in was canceled"));
assert.ok(!canceledPage.includes("PRIVATE_PROVIDER_DETAILS"));
assert.ok(html.includes('name="email"') && html.includes('name="password"'), "Password form must remain available.");
console.log("PASS: Microsoft form/action, email scope, trusted callback, PKCE cookie, safe cancellation and existing password form. No accounts or mail created.");
