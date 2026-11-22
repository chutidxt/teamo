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
const port = 3018;
const app = `http://127.0.0.1:${port}`;
const ORANGE = "rgb(255, 84, 23)";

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
  data(await client.from("users").insert({ user_id: user.id, first_name: role, last_name: "Test", student_id: `qb${run}${role[0]}`,
    department_id: department.department_id, bio: `Bio ${run}`, contact_info: `Contact ${run}` }), "Create synthetic profile");
  const skills = data(await client.from("skills").select("skill_id").order("skill_name").limit(2), "Read reference skills");
  data(await client.rpc("set_my_skills", { p_skills: skills.map((s) => ({ skill_id: s.skill_id, skill_level: "Beginner" })) }), "Complete skill onboarding");
  return { id: user.id, client, cookies: () => [...cookies].map(([name, value]) => ({ name, value, url: app })) };
}

async function scenario(name, fn) {
  try { await fn(); console.log(`PASS: ${name}`); }
  catch (error) { failures++; console.log(`FAIL: ${name}\n      ${String(error.message).split("\n").slice(0, 4).join("\n      ")}`); }
}

const widths = [{ name: "phone 375px", width: 375, height: 812 }, { name: "tablet 768px", width: 768, height: 1024 }, { name: "desktop 1280px", width: 1280, height: 900 }];

async function open(viewer, vp, path) {
  const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, reducedMotion: "reduce" });
  if (viewer) await context.addCookies(viewer.cookies());
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  await page.goto(app + path, { waitUntil: "networkidle" });
  return { context, page };
}

const box = async (locator) => {
  const found = await locator.first().boundingBox();
  assert.ok(found, "Button is not visible");
  return found;
};

async function expectOrder(page, vp, first, second, { phoneLayout = "stack", wideLayout = "row" } = {}) {
  const a = await box(first);
  const b = await box(second);
  const stacked = (vp.width < 640 && phoneLayout === "stack") || (vp.width >= 1024 && wideLayout === "stack");
  if (stacked) assert.ok(Math.abs(a.x - b.x) < 4 && a.y < b.y, `stacked: ${JSON.stringify([a.x, a.y])} then ${JSON.stringify([b.x, b.y])}`);
  else assert.ok(Math.abs(a.y - b.y) < 4 && a.x < b.x, `row: ${JSON.stringify([a.x, a.y])} then ${JSON.stringify([b.x, b.y])}`);
}

async function expectRightAligned(locator, containerSelector) {
  const gap = await locator.first().evaluate((el, selector) => {
    const container = el.closest(selector).getBoundingClientRect();
    return Math.round(container.right - el.getBoundingClientRect().right);
  }, containerSelector);
  assert.ok(gap >= 0 && gap < 40, `The last button is ${gap}px from the right edge of its container`);
}

async function noOverflow(page) {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  assert.equal(wide, false, "The page scrolls sideways");
}

async function smallButtons(page) {
  return page.evaluate(() => [...document.querySelectorAll("main a, main button, [role=alertdialog] button, form button")]
    .filter((e) => /rounded-lg/.test(e.className) && /font-semibold/.test(e.className) && /inline-flex/.test(e.className))
    .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.height < 43.5; })
    .map((e) => `${(e.innerText || e.getAttribute("aria-label") || "").trim().slice(0, 30)} ${Math.round(e.getBoundingClientRect().height)}px`));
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
  const make = async (key, seats, max) => {
    const id = data(await owner.client.rpc("create_project", { p_title: `Layout ${key} ${run}`, p_project_type_id: type[0].project_type_id,
      p_max_members: max, p_owner_position_id: roles[0].position_id, p_description: "Synthetic project for the button layout test.",
      p_positions: [{ position_id: roles[1].position_id, required_count: seats, skill_ids: [] }] }), `Create ${key} project`);
    projects.push(id);
    const position = data(await owner.client.from("project_positions").select("project_position_id").eq("project_id", id).eq("position_id", roles[1].position_id).single(), `Read ${key} position`);
    return { id, positionId: position.project_position_id };
  };
  const first = await make("one", 2, 3);
  const second = await make("two", 1, 2);
  data(await applicant.client.rpc("submit_application", { p_project_position_id: first.positionId, p_message: "Layout application" }), "Apply to the first project");

  web = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)], {
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1", NEXT_PUBLIC_SUPABASE_URL: api, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: local.PUBLISHABLE_KEY },
    stdio: ["ignore", "ignore", "inherit"], windowsHide: true,
  });
  for (let attempt = 0; ; attempt++) {
    try { await fetch(app + "/login", { signal: AbortSignal.timeout(1_000) }); break; }
    catch (error) { if (attempt === 40 || web.exitCode !== null) throw error; await delay(250); }
  }
  browser = await chromium.launch({ channel: "chrome", headless: true });

  for (const vp of widths) {
    const tablet = vp.width >= 640;

    await scenario(`My Projects: View project then Manage project, Create project on top [${vp.name}]`, async () => {
      const { context, page } = await open(owner, vp, "/my-projects");
      try {
        await expectOrder(page, vp, page.getByRole("link", { name: /View project for/ }), page.getByRole("link", { name: /Manage project for/ }));
        if (tablet) await expectRightAligned(page.getByRole("link", { name: /Manage project for/ }), "li");
        await noOverflow(page);
      } finally { await context.close(); }
    });

    await scenario(`Project page, owner: Edit project then Manage project in one row [${vp.name}]`, async () => {
      const { context, page } = await open(owner, vp, `/projects/${first.id}?from=explore`);
      try {
        await expectOrder(page, vp, page.getByRole("link", { name: "Edit project" }), page.getByRole("link", { name: "Manage project" }), { phoneLayout: "row" });
        await noOverflow(page);
      } finally { await context.close(); }
    });

    await scenario(`Project page: the seat badge sits at the top right of each position [${vp.name}]`, async () => {
      const { context, page } = await open(owner, vp, `/projects/${first.id}?from=explore`);
      try {
        const row = page.locator("#project-positions").locator("xpath=ancestor::section[1]").locator("li", { has: page.locator("h3") }).first();
        const heading = await box(row.locator("h3").first());
        const badge = await box(row.locator("span", { hasText: /seats? open|Filled|Closed/ }).first());
        const rowBox = await box(row);
        assert.ok(Math.abs(badge.y - heading.y) < 16, `The badge is ${Math.round(badge.y - heading.y)}px below the position name`);
        assert.ok(rowBox.x + rowBox.width - (badge.x + badge.width) < 40, "The badge should sit at the right edge of the row");
      } finally { await context.close(); }
    });

    await scenario(`Project page, applicant: Apply for a position is the one orange button [${vp.name}]`, async () => {
      const { context, page } = await open(applicant, vp, `/projects/${second.id}`);
      try {
        const apply = page.getByRole("link", { name: "Apply for a position" });
        assert.equal(await apply.evaluate((el) => getComputedStyle(el).backgroundColor), ORANGE);
        if (!tablet) assert.ok((await box(apply)).width >= (await box(apply.locator("xpath=.."))).width * 0.95, "Apply takes the full width on a phone");
        await noOverflow(page);
      } finally { await context.close(); }
    });

    await scenario(`Apply form: Back to project then Submit application, right-aligned [${vp.name}]`, async () => {
      const { context, page } = await open(applicant, vp, `/projects/${second.id}/apply`);
      try {
        await expectOrder(page, vp, page.getByRole("link", { name: "Back to project" }), page.getByRole("button", { name: "Submit application" }));
        if (tablet) await expectRightAligned(page.getByRole("button", { name: "Submit application" }), "form");
        await noOverflow(page);
      } finally { await context.close(); }
    });

    await scenario(`My Account: Edit profile is full width on phones and fits its text from sm [${vp.name}]`, async () => {
      const { context, page } = await open(owner, vp, "/account");
      try {
        const button = page.getByRole("button", { name: "Edit profile" });
        const edit = await box(button);
        const header = await box(page.locator("main header").first());
        if (tablet) {
          assert.ok(edit.width < header.width / 2, `Edit profile should fit its text (${Math.round(edit.width)}px of ${Math.round(header.width)}px)`);
          await expectRightAligned(button, "header");
        } else {
          assert.ok(Math.abs(edit.width - header.width) < 2, `Edit profile should fill the header on phones (${Math.round(edit.width)}px of ${Math.round(header.width)}px)`);
        }
        assert.ok(edit.height >= 43.5, `Edit profile is at least 44px tall (${Math.round(edit.height)}px)`);
        await noOverflow(page);
      } finally { await context.close(); }
    });

    await scenario(`Create project form: Cancel then Publish, one orange button [${vp.name}]`, async () => {
      const { context, page } = await open(owner, vp, "/projects/new");
      try {
        await expectOrder(page, vp, page.getByRole("button", { name: "Cancel", exact: true }), page.getByRole("button", { name: "Publish project" }));
        if (tablet) await expectRightAligned(page.getByRole("button", { name: "Publish project" }), "form");
        const orange = await page.locator("form button").evaluateAll((els, color) => els.filter((e) => getComputedStyle(e).backgroundColor === color && e.getBoundingClientRect().width > 0).map((e) => e.innerText.trim()), ORANGE);
        assert.deepEqual(orange, ["Publish project"], "Only Publish project is orange in the form");
        await noOverflow(page);
      } finally { await context.close(); }
    });

    await scenario(`Manage: End project order, Reject then Accept, modal order [${vp.name}]`, async () => {
      const { context, page } = await open(owner, vp, `/projects/${first.id}/manage`);
      try {
        const zone = page.locator('section[aria-labelledby="end-title"]');
        await expectOrder(page, vp, zone.getByRole("button", { name: "Cancel project" }), zone.getByRole("button", { name: "Mark as completed" }));
        if (tablet) await expectRightAligned(zone.getByRole("button", { name: "Mark as completed" }), "section");
        await expectOrder(page, vp, page.getByRole("button", { name: "Reject", exact: true }), page.getByRole("button", { name: "Accept", exact: true }), { phoneLayout: "row" });
        await zone.getByRole("button", { name: "Mark as completed" }).click();
        const dialog = page.getByRole("alertdialog");
        await dialog.waitFor();
        const a = await box(dialog.getByRole("button", { name: "Cancel", exact: true }));
        const b = await box(dialog.getByRole("button", { name: "Mark as completed" }));
        assert.ok(Math.abs(a.x - b.x) < 4 && a.y < b.y, "The modal stacks Cancel above the confirm button");
        await noOverflow(page);
      } finally { await context.close(); }
    });

    await scenario(`My Applications expanded: Cancel application then View project, toggle on the right [${vp.name}]`, async () => {
      const { context, page } = await open(applicant, vp, "/applications");
      try {
        await page.getByRole("button", { name: /Show details/ }).first().click();
        await expectRightAligned(page.getByRole("button", { name: /Hide details/ }), "li");
        await expectOrder(page, vp, page.getByRole("button", { name: "Cancel application" }), page.getByRole("link", { name: "View project" }));
        if (tablet) await expectRightAligned(page.getByRole("link", { name: "View project" }), "li");
        await noOverflow(page);
      } finally { await context.close(); }
    });

    await scenario(`Home: Create project is top-aligned with the heading, buttons are 44 px [${vp.name}]`, async () => {
      const { context, page } = await open(owner, vp, "/");
      try {
        if (tablet) {
          const button = await box(page.getByRole("link", { name: "Create project" }));
          const heading = await box(page.locator("h1"));
          assert.ok(Math.abs(button.y - heading.y) < 4, `Create project is ${Math.round(button.y - heading.y)}px below the heading`);
        }
        assert.deepEqual(await smallButtons(page), [], "Every button is at least 44 px tall");
        await noOverflow(page);
      } finally { await context.close(); }
    });

    await scenario(`Auth pages: orange submit buttons and 44 px links [${vp.name}]`, async () => {
      for (const [path, name] of [["/login", "Log in"], ["/signup", "Sign up"], ["/verify-email", "Resend confirmation email"], ["/forgot-password", "Send reset link"]]) {
        const { context, page } = await open(null, vp, path);
        try {
          const submit = page.getByRole("button", { name, exact: true });
          assert.equal(await submit.evaluate((el) => getComputedStyle(el).backgroundColor), ORANGE, `${path} submit is orange`);
          assert.deepEqual(await smallButtons(page), [], `${path} has buttons under 44 px`);
          await noOverflow(page);
        } finally { await context.close(); }
      }
    });
  }
  for (const vp of [...widths, { name: "phone 600px", width: 600, height: 900 }]) {
    await scenario(`Auth pages: email form, then "or", then Microsoft, then the footer links [${vp.name}]`, async () => {
      for (const [path, submitName, footerLink] of [["/login", "Log in", "Sign up"], ["/signup", "Sign up", "Log in"]]) {
        const { context, page } = await open(null, vp, path);
        try {
          const submit = await box(page.getByRole("button", { name: submitName, exact: true }));
          const divider = await box(page.getByRole("separator", { name: "or" }));
          const microsoftButton = page.getByRole("button", { name: "Continue with Microsoft" });
          const microsoft = await box(microsoftButton);
          const footer = await box(page.getByRole("link", { name: footerLink, exact: true }));
          assert.ok(submit.y < divider.y && divider.y < microsoft.y && microsoft.y < footer.y, `${path}: expected submit < or < Microsoft < footer link, got y ${[submit.y, divider.y, microsoft.y, footer.y].map(Math.round)}`);
          assert.ok(microsoft.width >= submit.width - 2, `${path}: Microsoft should be as wide as the submit button`);
          assert.ok(microsoft.height >= 44, `${path}: Microsoft button is ${Math.round(microsoft.height)}px tall`);
          const style = await microsoftButton.evaluate((el) => ({ border: getComputedStyle(el).borderTopWidth, background: getComputedStyle(el).backgroundColor }));
          assert.equal(style.border, "1px", `${path}: Microsoft should be an outline Button`);
          assert.equal(style.background, "rgb(255, 255, 255)", `${path}: Microsoft should have a white background`);
          await noOverflow(page);
        } finally { await context.close(); }
      }
    });
  }
  for (const vp of [...widths, { name: "phone 600px", width: 600, height: 900 }]) {
    const tablet = vp.width >= 640;
    await scenario(`Home and My Projects: Create project is full width below sm and fits its text from sm [${vp.name}]`, async () => {
      for (const path of ["/", "/my-projects"]) {
        const { context, page } = await open(owner, vp, path);
        try {
          const create = await box(page.getByRole("link", { name: "Create project" }));
          const header = await box(page.locator("main header, main section").first());
          if (tablet) assert.ok(create.width < header.width / 2, `${path}: Create project should fit its text (${Math.round(create.width)}px of ${Math.round(header.width)}px)`);
          else assert.ok(create.width >= header.width - 2, `${path}: Create project should fill the width on phones (${Math.round(create.width)}px of ${Math.round(header.width)}px)`);
          await noOverflow(page);
        } finally { await context.close(); }
      }
    });
  }

  await scenario("Edit profile: the skill Add button is outline like Add position and Add contact", async () => {
    const { context, page } = await open(owner, widths[0], "/account");
    try {
      await page.getByRole("button", { name: "Edit profile" }).click();
      const add = page.getByRole("button", { name: "Add", exact: true });
      await add.waitFor();
      const style = await add.evaluate((el) => ({ background: getComputedStyle(el).backgroundColor, border: getComputedStyle(el).borderTopWidth }));
      assert.equal(style.background, "rgb(255, 255, 255)", `Add should have a white background, not ${style.background}`);
      assert.equal(style.border, "1px", "Add should have an outline");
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
else console.log("\nAll button layout scenarios passed.");
