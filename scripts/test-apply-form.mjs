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
const port = 3016;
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
  await context.addCookies(viewer.cookies());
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
  const skills = data(await owner.client.from("skills").select("skill_id").order("skill_name").limit(2), "Read reference skills");
  assert.equal(roles.length, 2, "Two reference positions are required.");
  projectId = data(await owner.client.rpc("create_project", { p_title: `ApplyForm ${run}`, p_project_type_id: type[0].project_type_id,
    p_max_members: 2, p_owner_position_id: roles[0].position_id, p_description: "Synthetic project for the apply form test.",
    p_positions: [{ position_id: roles[1].position_id, required_count: 1, skill_ids: skills.map((s) => s.skill_id) }] }), "Create synthetic project");

  const projectPosition = data(await owner.client.from("project_positions").select("project_position_id")
    .eq("project_id", projectId).eq("position_id", roles[1].position_id).single(), "Read project position");
  const openPositionId = projectPosition.project_position_id;

  web = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)], {
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1", NEXT_PUBLIC_SUPABASE_URL: api, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: local.PUBLISHABLE_KEY },
    stdio: ["ignore", "ignore", "inherit"], windowsHide: true,
  });
  for (let attempt = 0; ; attempt++) {
    try { await fetch(app + "/login", { signal: AbortSignal.timeout(1_000) }); break; }
    catch (error) { if (attempt === 40 || web.exitCode !== null) throw error; await delay(250); }
  }
  browser = await chromium.launch({ channel: "chrome", headless: true });

  const desktop = { width: 1280, height: 900 };
  const phone = { width: 375, height: 800 };
  const applyPath = `/projects/${projectId}/apply`;

  await scenario("submitting without a position shows the server message, not a browser prompt", async () => {
    const { context, page } = await open(desktop, applyPath, applicant);
    try {
      await page.getByRole("button", { name: "Submit application" }).click();
      await page.getByRole("alert").filter({ hasText: "Choose the position you want to apply for." }).waitFor();
      assert.equal(page.url().includes(applyPath), true, "Should stay on the apply page");
    } finally { await context.close(); }
  });

  await scenario("picking a position with the mouse shows its recommended skills", async () => {
    const { context, page } = await open(desktop, applyPath, applicant);
    try {
      const position = page.getByRole("combobox", { name: "Position" });
      await position.click();
      await page.getByRole("option", { name: roles[1].position_name, exact: true }).click();
      assert.match(await position.textContent(), new RegExp(roles[1].position_name));
      await page.getByRole("heading", { name: "Recommended skills" }).waitFor();
      assert.equal(await page.locator('input[type="hidden"][name="position"]').inputValue(), openPositionId);
    } finally { await context.close(); }
  });

  await scenario("picking a position with the keyboard, then submitting, creates one application", async () => {
    const { context, page } = await open(desktop, applyPath, applicant);
    try {
      const position = page.getByRole("combobox", { name: "Position" });
      await position.focus();
      await page.keyboard.press("Enter");
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Enter");
      assert.equal(await position.evaluate((el) => el.id === document.activeElement.id), true, "Focus should stay on Position");
      await page.getByLabel("Introduction (optional)").fill(`Hello from ${run}`);
      await page.getByRole("button", { name: "Submit application" }).click();
      await page.waitForURL(/\/applications/);
      const rows = data(await owner.client.from("applications").select("application_id,message,project_position_id")
        .eq("project_id", projectId).eq("user_id", applicant.id), "Read created application");
      assert.equal(rows.length, 1, `Expected 1 application, found ${rows.length}`);
      assert.equal(rows[0].project_position_id, openPositionId, "Application should be for the chosen position");
      assert.equal(rows[0].message, `Hello from ${run}`);
    } finally { await context.close(); }
  });

  await scenario("on a phone each position option is at least 44 px tall", async () => {
    const { context, page } = await open(phone, applyPath, applicant);
    try {
      await page.getByRole("combobox", { name: "Position" }).click();
      const heights = await page.getByRole("option").evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height));
      assert.ok(heights.length >= 1, "The options should be listed");
      for (const h of heights) assert.ok(h >= 44, `Option is ${h}px tall`);
    } finally { await context.close(); }
  });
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
else console.log("\nAll apply form scenarios passed.");
