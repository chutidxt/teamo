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
const port = 3035;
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
let web;
let browser;
let failures = 0;

function data(response, task) {
  if (response.error) throw new Error(`${task}: ${response.error.message}`);
  return response.data;
}

async function account(role, { profile = true, firstName = role } = {}) {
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
  if (profile) {
    const department = data(await client.from("departments").select("department_id").limit(1).single(), "Read reference department");
    data(await client.from("users").insert({ user_id: user.id, first_name: firstName, last_name: "Test", student_id: `qa${run}${role[0]}`,
      department_id: department.department_id, bio: `Bio ${run}`, contact_info: `Contact ${run}` }), "Create synthetic profile");
    const skills = data(await client.from("skills").select("skill_id").order("skill_name").limit(2), "Read reference skills");
    data(await client.rpc("set_my_skills", { p_skills: skills.map((s) => ({ skill_id: s.skill_id, skill_level: "Beginner" })) }), "Complete skill onboarding");
  }
  return { id: user.id, client, cookies: () => [...cookies].map(([name, value]) => ({ name, value, url: app })) };
}

async function scenario(name, fn) {
  if (process.env.ONLY && !name.includes(process.env.ONLY)) return;
  try { await fn(); console.log(`PASS: ${name}`); }
  catch (error) { failures++; console.log(`FAIL: ${name}\n      ${String(error.message).split("\n").slice(0, 5).join("\n      ")}`); }
}

async function open(viewport, path, viewer) {
  const context = await browser.newContext({ viewport, reducedMotion: "reduce" });
  if (viewer) await context.addCookies(viewer.cookies());
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  await page.goto(app + path, { waitUntil: "networkidle" });
  await page.locator("h1").first().waitFor();
  return { context, page };
}

async function overflowing(page) {
  return page.evaluate(() => {
    const width = window.innerWidth;
    const offenders = [];
    const clipped = (el) => {
      for (let parent = el.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
        const x = getComputedStyle(parent).overflowX;
        if (x === "auto" || x === "scroll" || x === "hidden") return parent.getBoundingClientRect().right <= width + 1;
      }
      return false;
    };
    for (const el of document.querySelectorAll("body *")) {
      if (getComputedStyle(el).position === "fixed" || clipped(el)) continue;
      const r = el.getBoundingClientRect();
      const cls = `${el.tagName.toLowerCase()}.${String(el.className).split(" ").slice(0, 3).join(".")}`;
      if (r.width && r.right > width + 1) offenders.push(`${cls} right=${Math.round(r.right)}`);
      else if (el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0 && getComputedStyle(el).overflowX === "visible" && el.children.length === 0) offenders.push(`${cls} text wider than its box (${el.scrollWidth}px in ${el.clientWidth}px): "${(el.textContent || "").slice(0, 20)}"`);
      if (offenders.length >= 4) break;
    }
    return { scroll: document.documentElement.scrollWidth > width + 1, offenders };
  });
}

async function smallButtons(page) {
  return page.evaluate(() => [...document.querySelectorAll("main a, main button, form button")]
    .filter((e) => /rounded-lg/.test(e.className) && /font-semibold/.test(e.className) && /inline-flex/.test(e.className))
    .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.height < 43.5; })
    .map((e) => `${(e.innerText || e.getAttribute("aria-label") || "").trim().slice(0, 30)} ${Math.round(e.getBoundingClientRect().height)}px`));
}

const VIEWPORTS = [
  { name: "iPhone SE 375x667", width: 375, height: 667 },
  { name: "phone 375x812", width: 375, height: 812 },
  { name: "phone 600px", width: 600, height: 900 },
  { name: "tablet 768px", width: 768, height: 1024 },
  { name: "desktop 1280px", width: 1280, height: 800 },
];
const unbroken = (length, char) => char.repeat(length);

try {
  const probe = createServer();
  probe.listen(port, "127.0.0.1");
  await once(probe, "listening");
  await new Promise((resolve, reject) => probe.close((error) => error ? reject(error) : resolve()));

  const owner = await account("owner", { firstName: unbroken(80, "A").slice(0, 1) + unbroken(79, "a") });
  const applicant = await account("applicant");
  const fresh = await account("fresh", { profile: false });
  const roles = data(await owner.client.from("positions").select("position_id").order("position_name").limit(3), "Read reference positions");
  const types = Object.fromEntries(data(await owner.client.from("project_types").select("project_type_id,type_name"), "Read reference types").map((row) => [row.type_name, row.project_type_id]));
  const skills = data(await owner.client.from("skills").select("skill_id").order("skill_name").limit(2), "Read reference skills");
  const make = async (title, seats = 1) => {
    const id = data(await owner.client.rpc("create_project", {
      p_title: title, p_project_type_id: types.Hackathon, p_max_members: seats + 1, p_owner_position_id: roles[0].position_id,
      p_description: unbroken(300, "d"), p_event_name: unbroken(150, "N"), p_organizer: unbroken(100, "O"),
      p_event_location: unbroken(200, "L"), p_event_url: `https://example.com/${unbroken(150, "u")}`,
      p_event_description: unbroken(400, "e"),
      p_positions: [{ position_id: roles[1].position_id, required_count: seats, skill_ids: skills.map((s) => s.skill_id) }],
    }), `Create ${title.slice(0, 10)}`);
    const position = data(await owner.client.from("project_positions").select("project_position_id").eq("project_id", id).eq("position_id", roles[1].position_id).single(), "Read position");
    return { id, positionId: position.project_position_id };
  };
  const long = await make(unbroken(150, "Z"));
  const rejected = await make(`Rejected ${unbroken(120, "R")}`);
  const available = await make("Open for the apply page");
  data(await applicant.client.rpc("submit_application", { p_project_position_id: long.positionId, p_message: unbroken(500, "m") }), "Apply to the long project");
  const application = data(await applicant.client.rpc("submit_application", { p_project_position_id: rejected.positionId, p_message: "Hello" }), "Apply to the second project");
  const applicationId = application.application_id ?? application;
  data(await owner.client.rpc("decide_application", { p_application_id: applicationId, p_decision: "REJECTED", p_rejection_feedback: unbroken(300, "f") }), "Reject with long feedback");

  web = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)], {
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1", NEXT_PUBLIC_SUPABASE_URL: api, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: local.PUBLISHABLE_KEY },
    stdio: ["ignore", "ignore", "inherit"], windowsHide: true,
  });
  for (let attempt = 0; ; attempt++) {
    try { await fetch(app + "/login", { signal: AbortSignal.timeout(1_000) }); break; }
    catch (error) { if (attempt === 40 || web.exitCode !== null) throw error; await delay(250); }
  }
  browser = await chromium.launch({ channel: "chrome", headless: true });

  const PAGES = [
    ["Home (owner)", owner, "/"],
    ["Home (applicant)", applicant, "/"],
    ["Explore", owner, "/explore"],
    ["My Projects", owner, "/my-projects"],
    ["My Applications", applicant, "/applications"],
    ["Account", owner, "/account"],
    ["Project page", applicant, `/projects/${long.id}?from=explore`],
    ["Project page (owner)", owner, `/projects/${long.id}?from=my-projects`],
    ["Apply", applicant, `/projects/${available.id}/apply`],
    ["Manage", owner, `/projects/${long.id}/manage`],
    ["Edit project", owner, `/projects/${long.id}/edit`],
    ["Create project", owner, "/projects/new"],
  ];
  for (const vp of VIEWPORTS) {
    for (const [label, viewer, path] of PAGES) {
      await scenario(`${label}: no sideways scroll and buttons are at least 44px [${vp.name}]`, async () => {
        const { context, page } = await open(vp, path, viewer);
        try {
          const found = await overflowing(page);
          assert.equal(found.scroll, false, `The page scrolls sideways: ${found.offenders.join("; ")}`);
          assert.deepEqual(found.offenders, [], "Elements run past the right edge");
          assert.deepEqual(await smallButtons(page), [], "Buttons under 44px");
        } finally { await context.close(); }
      });
    }

    await scenario(`Account edit mode fits and its buttons are at least 44px [${vp.name}]`, async () => {
      const { context, page } = await open(vp, "/account", owner);
      try {
        await page.getByRole("button", { name: "Edit profile" }).click();
        await page.locator("#first_name").waitFor();
        const found = await overflowing(page);
        assert.equal(found.scroll, false, `The page scrolls sideways: ${found.offenders.join("; ")}`);
        assert.deepEqual(await smallButtons(page), [], "Buttons under 44px");
      } finally { await context.close(); }
    });

    await scenario(`Onboarding fits and limits its fields [${vp.name}]`, async () => {
      const { context, page } = await open(vp, "/onboarding", fresh);
      try {
        const found = await overflowing(page);
        assert.equal(found.scroll, false, `The page scrolls sideways: ${found.offenders.join("; ")}`);
        assert.equal(await page.getByLabel("First name").count(), 1, "The first name label reads First name");
        assert.equal(await page.getByLabel("Last name").count(), 1, "The last name label reads Last name");
        assert.equal(await page.locator("#first_name").getAttribute("maxlength"), "100");
        assert.equal(await page.locator("#last_name").getAttribute("maxlength"), "100");
        assert.equal(await page.locator("#bio").getAttribute("maxlength"), "500");
      } finally { await context.close(); }
    });
  }

  await scenario("Pasting more than 500 characters into the onboarding bio keeps 500, like My Account", async () => {
    const { context, page } = await open(VIEWPORTS[1], "/onboarding", fresh);
    try {
      await page.locator("#bio").fill("b".repeat(600));
      assert.equal((await page.locator("#bio").inputValue()).length, 500);
    } finally { await context.close(); }
  });

  for (const vp of [{ name: "landscape phone 667x375", width: 667, height: 375 }, { name: "landscape SE 568x320", width: 568, height: 320 }]) {
    await scenario(`Confirm dialogs fit a short screen and can scroll [${vp.name}]`, async () => {
      const { context, page } = await open(vp, `/projects/${long.id}/manage`, owner);
      try {
        await page.getByRole("button", { name: "Cancel project" }).click();
        const dialog = page.getByRole("alertdialog");
        await dialog.waitFor();
        const box = await dialog.boundingBox();
        assert.ok(box.y >= 0 && box.y + box.height <= vp.height + 1, `The dialog (${Math.round(box.y)}-${Math.round(box.y + box.height)}px) does not fit a ${vp.height}px tall screen`);
      } finally { await context.close(); }
    });

    await scenario(`The recruiting switch dialog fits a short screen [${vp.name}]`, async () => {
      const { context, page } = await open(vp, `/projects/${long.id}/manage`, owner);
      try {
        await page.getByRole("switch", { name: "Accepting applications" }).click();
        const dialog = page.getByRole("alertdialog");
        await dialog.waitFor();
        const box = await dialog.boundingBox();
        assert.ok(box.y >= 0 && box.y + box.height <= vp.height + 1, `The dialog (${Math.round(box.y)}-${Math.round(box.y + box.height)}px) does not fit a ${vp.height}px tall screen`);
      } finally { await context.close(); }
    });
  }

  for (const width of [640, 700, 768, 1024]) {
    await scenario(`The date picker panel stays on screen in the right-hand column [${width}px wide]`, async () => {
      const { context, page } = await open({ width, height: 900 }, "/projects/new", owner);
      try {
        await page.locator("#project_type_id").click();
        await page.getByRole("option", { name: "Hackathon", exact: true }).click();
        for (const id of ["event_date", "deadline"]) {
          await page.locator(`#${id}`).scrollIntoViewIfNeeded();
          await page.locator(`#${id}`).click();
          const box = await page.locator(`#${id}-calendar`).boundingBox();
          assert.ok(box.x >= 0 && box.x + box.width <= width + 1, `${id}: the calendar (${Math.round(box.x)}-${Math.round(box.x + box.width)}px) runs past a ${width}px screen`);
          await page.keyboard.press("Escape");
        }
      } finally { await context.close(); }
    });
  }

  await scenario("Apply: the Show all button is at least 44px tall", async () => {
    const { context, page } = await open(VIEWPORTS[1], `/projects/${available.id}/apply`, applicant);
    try {
      await page.locator("#apply-position").click();
      await page.getByRole("option").first().click();
      const chips = page.locator("ul li").filter({ hasText: /\w/ });
      void chips;
      const showAll = page.getByRole("button", { name: /^Show all/ });
      if (await showAll.count()) assert.ok((await showAll.boundingBox()).height >= 43.5, "Show all is under 44px");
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
  if (users.length) {
    const list = users.map(literal).join(",");
    const owned = `select project_id from public.projects where created_by in (${list})`;
    const sql = ["begin;",
      `delete from public.applications where project_id in (${owned}) or user_id in (${list});`,
      `delete from public.project_positions where project_id in (${owned});`,
      `delete from public.projects where created_by in (${list});`,
      `delete from auth.users where id in (${list});`, "commit;"].join(" ");
    execFileSync("docker", ["exec", "supabase_db_teamo-local", "psql", "-v", "ON_ERROR_STOP=1", "-U", "postgres", "-d", "postgres", "-c", sql], { stdio: ["ignore", "ignore", "inherit"] });
    console.log("Removed only the synthetic accounts and projects from this run.");
  }
}
if (failures) { console.log(`\n${failures} scenario(s) failed.`); process.exitCode = 1; }
else console.log("\nAll responsive scenarios passed.");
