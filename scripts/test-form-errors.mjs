import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { existsSync, readdirSync, statSync } from "node:fs";
import { createServer } from "node:net";
import { setTimeout as delay } from "node:timers/promises";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { chromium } from "playwright";

const api = "http://127.0.0.1:55321";
const port = 3019;
const app = `http://127.0.0.1:${port}`;

assert.ok(existsSync(".next/BUILD_ID"), "Run npm run build before this check.");
const newestSource = (dir) => readdirSync(dir, { withFileTypes: true, recursive: true })
  .filter((entry) => entry.isFile()).map((entry) => statSync(`${entry.parentPath}/${entry.name}`).mtimeMs).reduce((a, b) => Math.max(a, b), 0);
assert.ok(statSync(".next/BUILD_ID").mtimeMs >= newestSource("src"), "The build is older than your source files. Run npm run build, then run this check again.");
const local = JSON.parse(execFileSync(process.execPath, ["node_modules/supabase/dist/supabase.js", "status", "-o", "json"], {
  encoding: "utf8", stdio: ["ignore", "pipe", "ignore"],
}));
assert.equal(local.API_URL, api, "This check requires the teamo-local stack on port 55321.");
const admin = createClient(api, local.SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
const run = randomUUID().slice(0, 8);
const users = [];
let projectId;
let web;
let browser;
let failures = 0;

function data(response, task) {
  if (response.error) throw new Error(`${task}: ${response.error.message}`);
  return response.data;
}

async function account(role) {
  const email = `teamo-test-${role}-${run}@kmutt.ac.th`;
  const password = randomUUID();
  const { user } = data(await admin.auth.admin.createUser({ email, password, email_confirm: true }), "Create synthetic account");
  users.push(user.id);
  const cookies = new Map();
  const client = createServerClient(api, local.PUBLISHABLE_KEY, { cookies: {
    getAll: () => [...cookies].map(([name, value]) => ({ name, value })),
    setAll: (updates) => updates.forEach(({ name, value }) => cookies.set(name, value)),
  } });
  data(await client.auth.signInWithPassword({ email, password }), "Sign in synthetic account");
  const department = data(await client.from("departments").select("department_id").limit(1).single(), "Read reference department");
  data(await client.from("users").insert({ user_id: user.id, first_name: role, last_name: "Test", student_id: `qa${run}${role[0]}`,
    department_id: department.department_id, bio: `Bio ${run}`, contact_info: `Contact ${run}` }), "Create synthetic profile");
  const skills = data(await client.from("skills").select("skill_id").order("skill_name").limit(2), "Read reference skills");
  data(await client.rpc("set_my_skills", { p_skills: skills.map((s) => ({ skill_id: s.skill_id, skill_level: "Beginner" })) }), "Complete skill onboarding");
  return { id: user.id, client, cookies: () => [...cookies].map(([name, value]) => ({ name, value, url: app })) };
}

async function scenario(name, fn) {
  try { await fn(); console.log(`PASS: ${name}`); }
  catch (error) { failures++; console.log(`FAIL: ${name}\n      ${String(error.message).split("\n").slice(0, 4).join("\n      ")}`); }
}

async function open(viewport, path, viewer) {
  const context = await browser.newContext({ viewport, reducedMotion: "reduce" });
  if (viewer) await context.addCookies(viewer.cookies());
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  await page.goto(app + path, { waitUntil: "networkidle" });
  return { context, page };
}


try {
  const probe = createServer();
  probe.listen(port, "127.0.0.1");
  await once(probe, "listening");
  await new Promise((resolve, reject) => probe.close((error) => error ? reject(error) : resolve()));

  const owner = await account("owner");
  const applicant = await account("applicant");
  const roles = data(await owner.client.from("positions").select("position_id,position_name").order("position_name").limit(2), "Read reference positions");
  const type = data(await owner.client.from("project_types").select("project_type_id").order("type_name").limit(1), "Read reference types");
  projectId = data(await owner.client.rpc("create_project", { p_title: `FormErrors ${run}`, p_project_type_id: type[0].project_type_id,
    p_max_members: 2, p_owner_position_id: roles[0].position_id, p_description: "Synthetic project for the form error test.",
    p_positions: [{ position_id: roles[1].position_id, required_count: 1, skill_ids: [] }] }), "Create synthetic project");

  web = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)], {
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1", NEXT_PUBLIC_SUPABASE_URL: api, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: local.PUBLISHABLE_KEY },
    stdio: ["ignore", "ignore", "inherit"], windowsHide: true,
  });
  for (let attempt = 0; ; attempt++) {
    try { await fetch(app + "/login", { signal: AbortSignal.timeout(1_000) }); break; }
    catch (error) { if (attempt === 40 || web.exitCode !== null) throw error; await delay(250); }
  }
  browser = await chromium.launch({ channel: "chrome", headless: true });

  for (const vp of [{ name: "phone 375px", width: 375, height: 800 }, { name: "desktop 1280px", width: 1280, height: 900 }]) {
    await scenario(`Log in: empty submit shows errors under the fields and typing clears them [${vp.name}]`, async () => {
      const { context, page } = await open(vp, "/login");
      try {
        await page.locator("#email").focus();
        await page.keyboard.press("Tab");
        await page.keyboard.press("Tab");
        assert.equal(await page.getByText("Enter your email address.").count(), 0, "Tabbing through Log in should not show errors");
        await page.getByRole("button", { name: "Log in", exact: true }).click();
        await page.getByText("Enter your email address.").waitFor();
        await page.getByText("Enter your password.").waitFor();
        assert.equal(await page.locator("input:invalid").count(), 0, "No native validation should block the form");
        await page.locator("#email").fill("name@kmutt.ac.th");
        await page.getByText("Enter your email address.").waitFor({ state: "detached" });
        await page.locator("#password").fill("password1");
        await page.getByText("Enter your password.").waitFor({ state: "detached" });
      } finally { await context.close(); }
    });

    await scenario(`Sign up: empty submit and mismatch show errors, fixing clears them [${vp.name}]`, async () => {
      const { context, page } = await open(vp, "/signup");
      try {
        await page.getByRole("button", { name: "Sign up", exact: true }).click();
        await page.getByText("Enter your email address.").waitFor();
        await page.getByText("Enter a password.").waitFor();
        await page.getByText("Confirm your password.").waitFor();
        await page.locator("#email").fill("name@kmutt.ac.th");
        await page.locator("#password").fill("password1");
        await page.locator("#confirm").fill("password2");
        await page.getByText("Passwords do not match.").waitFor();
        await page.locator("#confirm").fill("password1");
        await page.getByText("Passwords do not match.").waitFor({ state: "detached" });
      } finally { await context.close(); }
    });

    await scenario(`Forgot password: empty and invalid email show errors that clear when fixed [${vp.name}]`, async () => {
      const { context, page } = await open(vp, "/forgot-password");
      try {
        await page.getByRole("button", { name: "Send reset link" }).click();
        await page.getByText("Enter your email address.").waitFor();
        await page.locator("#email").fill("nope");
        await page.getByText("Enter a valid email address.").waitFor();
        await page.locator("#email").fill("name@kmutt.ac.th");
        await page.getByText("Enter a valid email address.").waitFor({ state: "detached" });
      } finally { await context.close(); }
    });

    await scenario(`Apply: submitting without a position shows the field error and choosing one clears it [${vp.name}]`, async () => {
      const { context, page } = await open(vp, `/projects/${projectId}/apply`, applicant);
      try {
        await page.getByRole("button", { name: "Submit application" }).click();
        const message = page.getByText("Choose the position you want to apply for.");
        await message.waitFor();
        await page.getByRole("combobox", { name: "Position" }).click();
        await page.getByRole("option", { name: roles[1].position_name, exact: true }).click();
        await message.waitFor({ state: "detached" });
      } finally { await context.close(); }
    });

    await scenario(`Create project: leaving Project type empty shows its error right away [${vp.name}]`, async () => {
      const { context, page } = await open(vp, "/projects/new", owner);
      try {
        await page.locator("#project_type_id").focus();
        await page.locator("#title, input[name=title]").first().focus();
        await page.locator("#project_type_id-error").waitFor();
      } finally { await context.close(); }
    });

    await scenario(`Edit profile: removing a saved photo asks first and Keep leaves it [${vp.name}]`, async () => {
      const photo = `${app}/saved-photo-for-test.png`;
      data(await owner.client.from("users").update({ profile_image_url: photo }).eq("user_id", owner.id).select("user_id"), "Give the synthetic profile a saved photo");
      const { context, page } = await open(vp, "/account", owner);
      const pageErrors = [];
      page.on("pageerror", (error) => pageErrors.push(error.message));
      try {
        await page.getByRole("button", { name: "Edit profile" }).click();
        await page.locator("#first_name").waitFor();
        const hidden = page.locator("input[name=profile_image_remove]");
        assert.equal(await page.locator("form").locator(`img[src="${photo}"]`).count(), 1, "The saved photo is shown");
        await page.getByRole("button", { name: "Remove image" }).click();
        const dialog = page.getByRole("alertdialog");
        await dialog.waitFor();
        assert.match(await dialog.innerText(), /Remove your photo\?/);
        await dialog.getByRole("button", { name: "Keep photo" }).click();
        await dialog.waitFor({ state: "detached" });
        assert.equal(await page.locator("form").locator(`img[src="${photo}"]`).count(), 1, "Keeping leaves the photo");
        assert.equal(await hidden.inputValue(), "0", "Nothing is marked for removal");
        await page.getByRole("button", { name: "Remove image" }).click();
        await dialog.getByRole("button", { name: "Remove photo" }).click();
        await dialog.waitFor({ state: "detached" });
        assert.equal(await page.locator("form").locator(`img[src="${photo}"]`).count(), 0, "Removing hides the photo");
        assert.equal(await hidden.inputValue(), "1", "The photo is marked for removal on save");
        assert.equal(await page.getByRole("button", { name: "Save changes" }).isEnabled(), true);
        assert.deepEqual(pageErrors, [], "No page errors");
      } finally { await context.close(); }
    });

    for (const field of ["event_name", "event_description"]) {
      await scenario(`Create project: switching to Personal Project after typing in ${field} asks first and the page stays usable [${vp.name}]`, async () => {
        const { context, page } = await open(vp, "/projects/new", owner);
        const pageErrors = [];
        page.on("pageerror", (error) => pageErrors.push(error.message));
        try {
          await page.locator("#project_type_id").click();
          await page.getByRole("option", { name: "Hackathon", exact: true }).click();
          await page.locator(`#${field}`).fill("Something typed");
          await page.locator("#project_type_id").click();
          await page.getByRole("option", { name: "Personal Project", exact: true }).click({ timeout: 5000 });
          const dialog = page.getByRole("alertdialog");
          await dialog.waitFor({ timeout: 5000 });
          assert.match(await dialog.innerText(), /event details/i);
          await dialog.getByRole("button", { name: "Keep editing" }).click({ timeout: 5000 });
          assert.equal(await page.locator(`#${field}`).inputValue(), "Something typed", "Keeping the details leaves what was typed");
          await page.locator("#project_type_id").click();
          await page.getByRole("option", { name: "Personal Project", exact: true }).click({ timeout: 5000 });
          await dialog.getByRole("button", { name: "Remove details" }).click({ timeout: 5000 });
          assert.equal(await page.locator(`#${field}`).count(), 0, "Event fields are removed after confirming");
          assert.deepEqual(pageErrors, [], "The form raised no page errors");
        } finally { await context.close(); }
      });
    }
  }
} catch (error) {
  failures++;
  console.log(`ERROR: ${error.message}`);
} finally {
  await browser?.close();
  if (web && web.exitCode === null) {
    const stopped = once(web, "exit");
    web.kill();
    await stopped;
  }
  const literal = (id) => { assert.match(id, /^[0-9a-f-]{36}$/); return `'${id}'`; };
  if (projectId || users.length) {
    const sql = ["begin;",
      ...(projectId ? [
        `delete from public.applications where project_id = ${literal(projectId)};`,
        `delete from public.project_positions where project_id = ${literal(projectId)};`,
        `delete from public.projects where project_id = ${literal(projectId)};`,
      ] : []),
      ...(users.length ? [`delete from auth.users where id in (${users.map(literal).join(",")});`] : []), "commit;"].join(" ");
    execFileSync("docker", ["exec", "supabase_db_teamo-local", "psql", "-v", "ON_ERROR_STOP=1", "-U", "postgres", "-d", "postgres", "-c", sql], { stdio: ["ignore", "ignore", "inherit"] });
    console.log("Removed only the synthetic accounts and project from this run.");
  }
}
if (failures) { console.log(`\n${failures} scenario(s) failed.`); process.exitCode = 1; }
else console.log("\nAll form error scenarios passed.");
