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
const port = 3015;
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
  data(await client.from("users").insert({ user_id: user.id, first_name: role, last_name: "Test", student_id: `qa-ls-${run}`,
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

async function pinToTop(page, selector, offset) {
  await page.evaluate(({ selector, offset }) => {
    document.body.style.paddingBottom = "900px";
    const el = document.querySelector(selector);
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo(0, top - offset);
  }, { selector, offset });
  await delay(150);
}

try {
  const probe = createServer();
  probe.listen(port, "127.0.0.1");
  await once(probe, "listening");
  await new Promise((resolve, reject) => probe.close((error) => error ? reject(error) : resolve()));

  const owner = await account("owner");
  const roles = data(await owner.client.from("positions").select("position_id,position_name").order("position_name").limit(2), "Read reference positions");
  const type = data(await owner.client.from("project_types").select("project_type_id,type_name").order("type_name").limit(2), "Read reference types");
  assert.equal(roles.length, 2, "Two reference positions are required.");
  assert.equal(type.length, 2, "Two reference project types are required.");
  projectId = data(await owner.client.rpc("create_project", { p_title: `ListSelect ${run}`, p_project_type_id: type[0].project_type_id,
    p_max_members: 2, p_owner_position_id: roles[0].position_id, p_description: "Synthetic project for the dropdown test.",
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

  const desktop = { width: 1280, height: 900 };
  const phone = { width: 375, height: 800 };

  await scenario("Sort is chosen with the mouse and writes ?sort=deadline", async () => {
    const { context, page } = await open(desktop, "/explore", owner);
    try {
      const sort = page.getByRole("combobox", { name: "Sort:" });
      await sort.click();
      assert.equal(await sort.getAttribute("aria-expanded"), "true");
      await page.getByRole("option", { name: "Deadline soon", exact: true }).click();
      await page.waitForURL(/sort=deadline/);
      assert.equal(await sort.getAttribute("aria-expanded"), "false");
      assert.match(await sort.textContent(), /Deadline soon/);
    } finally { await context.close(); }
  });

  await scenario("Project Type filter works from the keyboard and keeps focus on the control", async () => {
    const { context, page } = await open(desktop, "/explore", owner);
    try {
      const typeFilter = page.getByRole("combobox", { name: /Project Type/ });
      await typeFilter.click();
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Enter");
      await page.waitForURL(/type=/);
      const after = page.getByRole("combobox", { name: /Project Type/ });
      assert.equal(await after.evaluate((el) => el.id === document.activeElement.id), true, "Focus should stay on Project Type");
      assert.equal(await after.getAttribute("aria-expanded"), "false");
    } finally { await context.close(); }
  });

  await scenario("Escape closes the list, returns focus and keeps the value", async () => {
    const { context, page } = await open(desktop, "/explore", owner);
    try {
      const sort = page.getByRole("combobox", { name: "Sort:" });
      await sort.click();
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Escape");
      assert.equal(await sort.getAttribute("aria-expanded"), "false");
      assert.equal(await sort.evaluate((el) => el.id === document.activeElement.id), true, "Focus should return to the control");
      assert.match(await sort.textContent(), /Latest/);
      assert.ok(!page.url().includes("sort="), "Escape must not change the sort");
    } finally { await context.close(); }
  });

  await scenario("typing a letter jumps to the matching option", async () => {
    const { context, page } = await open(desktop, "/explore", owner);
    try {
      const sort = page.getByRole("combobox", { name: "Sort:" });
      await sort.focus();
      await page.keyboard.press("Enter");
      await page.keyboard.press("d");
      const active = await sort.getAttribute("aria-activedescendant");
      assert.ok(active, "A letter should highlight an option");
      assert.match(await page.locator(`[id="${active}"]`).textContent(), /Deadline soon/);
      await page.keyboard.press("Enter");
      await page.waitForURL(/sort=deadline/);
    } finally { await context.close(); }
  });

  await scenario("the navbar covers an open list instead of the list covering the navbar", async () => {
    const { context, page } = await open(desktop, "/explore", owner);
    try {
      await pinToTop(page, "#type", -20);
      await page.evaluate(() => document.getElementById("type").click());
      await page.waitForFunction(() => document.getElementById("type").getAttribute("aria-expanded") === "true");
      const point = await page.evaluate(() => {
        const list = document.querySelector('[role=listbox][aria-labelledby="type"]').getBoundingClientRect();
        const x = list.left + list.width / 2;
        const y = 40;
        const hit = document.elementFromPoint(x, y);
        return { covered: list.top < y && list.bottom > y, hitInHeader: Boolean(hit?.closest("header")) };
      });
      assert.equal(point.covered, true, "The list should reach the navbar area for this check");
      assert.equal(point.hitInHeader, true, "The navbar should be on top of the open list");
    } finally { await context.close(); }
  });

  await scenario("Create project: the chosen type reaches the hidden form field", async () => {
    const { context, page } = await open(desktop, "/projects/new", owner);
    try {
      await page.getByRole("combobox", { name: /Project type/ }).click();
      await page.getByRole("option", { name: type[1].type_name, exact: true }).click();
      const value = await page.locator('input[type="hidden"][name="project_type_id"]').inputValue();
      assert.equal(value, type[1].project_type_id);
    } finally { await context.close(); }
  });

  await scenario("Create project: picking a type clears the missing-type error", async () => {
    const { context, page } = await open(desktop, "/projects/new", owner);
    try {
      await page.getByRole("button", { name: /Publish project/ }).click();
      await page.locator("#project_type_id-error").waitFor();
      await page.getByRole("combobox", { name: /Project type/ }).click();
      await page.getByRole("option", { name: type[0].type_name, exact: true }).click();
      assert.equal(await page.locator("#project_type_id-error").count(), 0, "The type error should disappear after a pick");
      assert.notEqual(await page.locator("#project_type_id").getAttribute("aria-invalid"), "true");
    } finally { await context.close(); }
  });

  await scenario("on a phone each option is at least 44 px tall", async () => {
    const { context, page } = await open(phone, "/explore", owner);
    try {
      await page.getByRole("combobox", { name: "Sort:" }).click();
      const heights = await page.getByRole("option").evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height));
      assert.ok(heights.length >= 2, "The options should be listed");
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
else console.log("\nAll dropdown scenarios passed.");
