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
const port = 3017;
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
const projects = [];
let web;
let browser;
let failures = 0;

const psql = (query) => execFileSync("docker", ["exec", "supabase_db_teamo-local", "psql", "-v", "ON_ERROR_STOP=1", "-U", "postgres", "-d", "postgres", "-tAc", query], { encoding: "utf8" }).trim();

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
  data(await client.from("users").insert({ user_id: user.id, first_name: role, last_name: "Test", student_id: `qr${run}${role[0]}`,
    department_id: department.department_id, bio: `Bio ${run}`, contact_info: `Contact ${run}` }), "Create synthetic profile");
  const skills = data(await client.from("skills").select("skill_id").order("skill_name").limit(2), "Read reference skills");
  data(await client.rpc("set_my_skills", { p_skills: skills.map((s) => ({ skill_id: s.skill_id, skill_level: "Beginner" })) }), "Complete skill onboarding");
  return { id: user.id, client, cookies: () => [...cookies].map(([name, value]) => ({ name, value, url: app })) };
}

async function scenario(name, fn) {
  try { await fn(); console.log(`PASS: ${name}`); }
  catch (error) { failures++; console.log(`FAIL: ${name}\n      ${String(error.message).split("\n").slice(0, 4).join("\n      ")}`); }
}

try {
  const probe = createServer();
  probe.listen(port, "127.0.0.1");
  await once(probe, "listening");
  await new Promise((resolve, reject) => probe.close((error) => error ? reject(error) : resolve()));

  const owner = await account("owner");
  const applicant = await account("applicant");
  const roles = data(await owner.client.from("positions").select("position_id").order("position_name").limit(2), "Read reference positions");
  const type = data(await owner.client.from("project_types").select("project_type_id").order("type_name").limit(1), "Read reference types");

  const create = async (key, seats, maxMembers) => {
    const id = data(await owner.client.rpc("create_project", { p_title: `Rec ${key} ${run}`, p_project_type_id: type[0].project_type_id,
      p_max_members: maxMembers, p_owner_position_id: roles[0].position_id, p_description: "Synthetic project for the recruiting rules test.",
      p_positions: [{ position_id: roles[1].position_id, required_count: seats, skill_ids: [] }] }), `Create ${key} project`);
    projects.push(id);
    const row = data(await owner.client.from("project_positions").select("project_position_id").eq("project_id", id).eq("position_id", roles[1].position_id).single(), `Read ${key} position`);
    return { id, title: `Rec ${key} ${run}`, positionId: row.project_position_id };
  };
  const open = await create("open", 2, 3);
  const expired = await create("expired", 2, 3);
  const full = await create("full", 1, 2);
  psql(`alter table public.projects disable trigger user; update public.projects set deadline = current_date - 5 where project_id = '${expired.id}'; alter table public.projects enable trigger user`);
  const fullApplication = data(await applicant.client.rpc("submit_application", { p_project_position_id: full.positionId, p_message: "fill the seat" }), "Apply to the full project");
  data(await owner.client.rpc("decide_application", { p_application_id: fullApplication.application_id, p_decision: "ACCEPTED", p_rejection_feedback: null }), "Accept to fill the seat");

  web = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)], {
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1", NEXT_PUBLIC_SUPABASE_URL: api, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: local.PUBLISHABLE_KEY },
    stdio: ["ignore", "ignore", "inherit"], windowsHide: true,
  });
  for (let attempt = 0; ; attempt++) {
    try { await fetch(app + "/login", { signal: AbortSignal.timeout(1_000) }); break; }
    catch (error) { if (attempt === 40 || web.exitCode !== null) throw error; await delay(250); }
  }
  browser = await chromium.launch({ channel: "chrome", headless: true });

  const explore = async (query) => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
    await context.addCookies(owner.cookies());
    const page = await context.newPage();
    page.setDefaultTimeout(10_000);
    await page.goto(`${app}/explore?q=${run}${query}`, { waitUntil: "networkidle" });
    const html = await page.content();
    await context.close();
    return html;
  };

  await scenario("by default Explore lists only the project that is still recruiting", async () => {
    const html = await explore("");
    assert.ok(html.includes(open.title), "The open project should be listed");
    assert.ok(!html.includes(expired.title), "A project past its Apply by date should be hidden");
    assert.ok(!html.includes(full.title), "A project with every seat filled should be hidden");
  });

  await scenario("with closed projects shown, the open one comes first and the others are marked Closed", async () => {
    const html = await explore("&closed=1");
    for (const project of [open, expired, full]) assert.ok(html.includes(project.title), `${project.title} should be listed`);
    assert.ok(html.indexOf(open.title) < html.indexOf(expired.title), "Open before expired");
    assert.ok(html.indexOf(open.title) < html.indexOf(full.title), "Open before full");
    assert.ok((html.match(/>Closed</g) ?? []).length >= 2, "The expired and the full project carry a Closed badge");
  });

  await scenario("a project with no Apply by date stays listed and accepts applications", async () => {
    assert.equal(psql(`select deadline is null from public.projects where project_id = '${open.id}'`), "t");
    assert.equal(psql(`select is_past_deadline from public.project_summaries where project_id = '${open.id}'`), "f");
    data(await applicant.client.rpc("submit_application", { p_project_position_id: open.positionId, p_message: "open-ended project" }), "Apply to the open-ended project");
  });

  await scenario("the database refuses applications once the Apply by date has passed", async () => {
    assert.equal(psql(`select is_past_deadline from public.project_summaries where project_id = '${expired.id}'`), "t");
    const response = await applicant.client.rpc("submit_application", { p_project_position_id: expired.positionId, p_message: "too late" });
    assert.equal(response.error?.message, "DEADLINE_PASSED");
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
  if (projects.length || users.length) {
    const sql = ["begin;",
      ...projects.flatMap((id) => [
        `delete from public.applications where project_id = ${literal(id)};`,
        `delete from public.project_positions where project_id = ${literal(id)};`,
        `delete from public.projects where project_id = ${literal(id)};`,
      ]),
      ...(users.length ? [`delete from auth.users where id in (${users.map(literal).join(",")});`] : []), "commit;"].join(" ");
    execFileSync("docker", ["exec", "supabase_db_teamo-local", "psql", "-v", "ON_ERROR_STOP=1", "-U", "postgres", "-d", "postgres", "-c", sql], { stdio: ["ignore", "ignore", "inherit"] });
    console.log("Removed only the synthetic accounts and projects from this run.");
  }
}
if (failures) { console.log(`\n${failures} scenario(s) failed.`); process.exitCode = 1; }
else console.log("\nAll recruiting rule scenarios passed.");
