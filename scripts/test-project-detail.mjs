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
const port = 3032;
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
  await page.locator("h1").first().waitFor();
  return { context, page };
}

const offset = (days) => {
  const date = new Date(Date.now() + days * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(date);
};
const shown = (iso) => new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Asia/Bangkok" }).format(new Date(`${iso}T00:00:00+07:00`));
const dayLabel = (iso) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Bangkok" }).format(new Date(`${iso}T00:00:00+07:00`));
const words = (count, word) => Array.from({ length: count }, (_, i) => `${word}${i}`).join(" ");

const BASE = ["Apply by", "Open seats", "Team size"];
const withDate = (noun) => ["Apply by", `${noun} date`, "Open seats", "Team size"];
const full = { name: "National AI Student Challenge", organizer: "KMUTT", description: "Teams build a model and pitch it on stage.", location: "KMUTT Bangmod, Hall B", prize: "50,000 baht", url: "https://example.com/challenge", date: true };
const CASES = [
  { key: "full", type: "Hackathon", event: full, section: true, labels: withDate("Hackathon"), stacked: false },
  { key: "name-and-date", type: "Competition", event: { name: "KMUTT Hack Night", date: true }, section: false, labels: ["Competition name", ...withDate("Competition")], stacked: true },
  { key: "date-only", type: "Hackathon", event: { date: true }, section: false, labels: withDate("Hackathon"), stacked: false },
  { key: "location-and-link", type: "Competition", event: { location: "Online (Discord)", url: "https://example.com/discord", date: true }, section: true, compact: true, labels: withDate("Competition"), stacked: false },
  { key: "description-only", type: "Hackathon", event: { description: "A friendly weekend build for first-year students.", date: true }, section: true, labels: withDate("Hackathon"), stacked: false },
  { key: "prize-only", type: "Competition", event: { prize: "10,000 baht", date: true }, section: false, labels: withDate("Competition"), stacked: false },
  { key: "organizer-only", type: "Hackathon", event: { organizer: "KMUTT", date: true }, section: false, labels: withDate("Hackathon"), stacked: false },
  { key: "nothing", type: "Competition", event: {}, section: false, labels: BASE, stacked: false },
  { key: "very-long", type: "Hackathon", event: { name: words(18, "Showcase").slice(0, 150), organizer: "Southeast Asia Interdisciplinary Innovation Association", description: `${words(40, "paragraph")}\n\n${words(30, "second")}`, location: words(30, "Hall").slice(0, 255), url: `https://example.com/${"a".repeat(200)}`, date: true }, section: true, labels: withDate("Hackathon"), stacked: false },
  { key: "name-organizer-prize", type: "Competition", event: { name: "Robotics Cup", organizer: "KMUTT", prize: "Trophy", date: true }, section: false, labels: ["Competition name", ...withDate("Competition")], stacked: true },
  { key: "name-and-description", type: "Hackathon", event: { name: "Design Sprint", description: "Two days, one brief, a prototype at the end.", date: true }, section: true, labels: withDate("Hackathon"), stacked: false },
  { key: "personal-project", type: "Personal Project", event: {}, section: false, labels: BASE, stacked: false },
];
const VIEWPORTS = [
  { name: "iPhone SE 375x667", width: 375, height: 667 },
  { name: "phone 375px", width: 375, height: 812 },
  { name: "tablet 768px", width: 768, height: 1024 },
  { name: "desktop 1280px", width: 1280, height: 800 },
];

async function pickDay(page, iso) {
  const target = page.getByRole("button", { name: new RegExp(`^${dayLabel(iso)}`) });
  for (let step = 0; step < 3 && (await target.count()) === 0; step++) await page.getByRole("button", { name: "Next month" }).click();
  await target.click();
}

async function facts(page) {
  return page.locator("header dl").evaluate((dl) => ({
    labels: [...dl.querySelectorAll("dt")].map((el) => el.textContent.trim()),
    values: [...dl.querySelectorAll("dd")].map((el) => el.textContent.trim()),
    labelSize: getComputedStyle(dl.querySelector("dt")).fontSize,
    valueLefts: [...dl.querySelectorAll("dd")].map((el) => Math.round(el.getBoundingClientRect().left)),
    firstWidth: Math.round(dl.querySelector("dt").parentElement.getBoundingClientRect().width),
    listWidth: Math.round(dl.getBoundingClientRect().width),
  }));
}

try {
  const probe = createServer();
  probe.listen(port, "127.0.0.1");
  await once(probe, "listening");
  await new Promise((resolve, reject) => probe.close((error) => error ? reject(error) : resolve()));

  const owner = await account("owner");
  const applicant = await account("applicant");
  const roles = data(await owner.client.from("positions").select("position_id,position_name").order("position_name").limit(3), "Read reference positions");
  const types = Object.fromEntries(data(await owner.client.from("project_types").select("project_type_id,type_name"), "Read reference types").map((row) => [row.type_name, row.project_type_id]));
  for (const name of ["Hackathon", "Competition", "Personal Project"]) assert.ok(types[name], `Project type ${name} must exist`);

  const ids = {};
  for (const item of CASES) {
    const e = item.event;
    ids[item.key] = data(await owner.client.rpc("create_project", {
      p_title: `Detail ${item.key} ${run}`, p_project_type_id: types[item.type], p_max_members: 2, p_owner_position_id: roles[0].position_id,
      p_description: "Synthetic project for the project page check.", p_deadline: offset(10),
      ...(e.date ? { p_event_date: offset(20) } : {}),
      ...(e.name ? { p_event_name: e.name } : {}), ...(e.organizer ? { p_organizer: e.organizer } : {}),
      ...(e.description ? { p_event_description: e.description } : {}), ...(e.location ? { p_event_location: e.location } : {}),
      ...(e.prize ? { p_prize: e.prize } : {}), ...(e.url ? { p_event_url: e.url } : {}),
      p_positions: [{ position_id: roles[1].position_id, required_count: 1, skill_ids: [] }],
    }), `Create synthetic project ${item.key}`);
  }

  web = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)], {
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1", NEXT_PUBLIC_SUPABASE_URL: api, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: local.PUBLISHABLE_KEY },
    stdio: ["ignore", "ignore", "inherit"], windowsHide: true,
  });
  for (let attempt = 0; ; attempt++) {
    try { await fetch(app + "/login", { signal: AbortSignal.timeout(1_000) }); break; }
    catch (error) { if (attempt === 40 || web.exitCode !== null) throw error; await delay(250); }
  }
  browser = await chromium.launch({ channel: "chrome", headless: true });

  for (const item of CASES) {
    const noun = item.type === "Personal Project" ? "Event" : item.type;
    await scenario(`Project page [${item.key}]: ${item.section ? `section "${noun} details"` : "no event section"}, facts ${item.labels.join(", ")}`, async () => {
      const { context, page } = await open(VIEWPORTS[3], `/projects/${ids[item.key]}?from=explore`, applicant);
      try {
        assert.equal(await page.locator("#project-event").count(), item.section ? 1 : 0, "Event section visibility");
        const heading = await page.locator("h2").allInnerTexts();
        assert.equal(heading.some((text) => /details$/.test(text)), item.section, "Details heading");
        if (item.section) {
          assert.equal(await page.locator("#project-event").innerText(), `${noun} details`, "Heading is named after the project type");
          const section = page.locator("section[aria-labelledby=project-event]");
          if (item.event.url) assert.equal(await section.getByRole("link", { name: new RegExp(`^${noun} page`) }).count(), 1, "Link pill uses the type word");
          if (item.event.name) assert.match(await section.innerText(), new RegExp(item.event.name.slice(0, 20)));
          const expectedLabels = [...(item.event.location ? ["Location"] : []), ...(item.event.prize ? ["Prize"] : [])];
          assert.deepEqual(await section.locator("dt").allInnerTexts(), expectedLabels, "Location and prize carry a label");
          if (item.event.location) assert.equal((await section.locator("dd").first().innerText()).trim(), item.event.location, "Location value");
          if (item.event.prize) assert.equal((await section.locator("dd").last().innerText()).trim(), item.event.prize, "Prize value");
          if (!item.compact && expectedLabels.length === 2) {
            const lefts = await section.locator("dd").evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().left)));
            assert.equal(new Set(lefts).size, 1, "Values line up in one column");
          }
          if (item.compact) {
            assert.equal(await section.getByText("Organized by").count(), 0);
            const a = await page.locator("#project-event").boundingBox();
            const b = await section.getByRole("link").boundingBox();
            assert.ok(Math.abs((a.y + a.height / 2) - (b.y + b.height / 2)) < 30, "Heading and link pill share one row");
          }
        }
        const f = await facts(page);
        assert.deepEqual(f.labels, item.labels, "Facts order");
        assert.equal(f.labelSize, item.stacked ? "12px" : "14px", item.stacked ? "Stacked grid labels are small" : "One-line labels use body size");
        if (item.event.name && !item.section) assert.equal(f.values[0], item.event.name, "Event name shows in the header");
        if (item.event.date) assert.equal(f.values[f.labels.indexOf(`${noun} date`)], shown(offset(20)), "Event date value");
        assert.equal(f.values[f.labels.indexOf("Apply by")], shown(offset(10)), "Apply by value");
      } finally { await context.close(); }
    });

    for (const vp of VIEWPORTS) {
      await scenario(`Project page [${item.key}] fits and aligns [${vp.name}]`, async () => {
        const { context, page } = await open(vp, `/projects/${ids[item.key]}?from=explore`, applicant);
        try {
          const wide = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
          assert.equal(wide, false, "No horizontal scroll");
          if (vp.width < 1024 && !item.stacked) {
            const f = await facts(page);
            assert.equal(new Set(f.valueLefts).size, 1, `Values line up in one column (${f.valueLefts.join(", ")})`);
          }
          if (item.stacked && vp.width < 640) {
            const f = await facts(page);
            assert.ok(f.firstWidth >= f.listWidth - 2, "The event name takes the full width");
          }
        } finally { await context.close(); }
      });
    }
  }

  await scenario("Create project: picking an event date and Apply by in the date picker publishes both on the project page", async () => {
    const { context, page } = await open(VIEWPORTS[3], "/projects/new", owner);
    try {
      await page.locator("#project_type_id").click();
      await page.getByRole("option", { name: "Hackathon", exact: true }).click();
      await page.locator("#title").fill(`Detail created ${run}`);
      await page.locator("#description").fill("Synthetic project made through the Create form.");
      await page.locator("#event_name").fill("Picker Hack");
      await page.locator("#event_date").click();
      await pickDay(page, offset(7));
      assert.equal(await page.locator("input[name=event_date]").inputValue(), offset(7), "Event date from the picker");
      assert.equal(await page.locator("input[name=deadline]").inputValue(), offset(7), "Apply by follows the event date");
      await page.locator("#deadline").click();
      const late = page.locator('button[aria-label*="Applications must close on or before"]');
      assert.ok((await late.count()) > 0 || await page.getByRole("button", { name: "Next month" }).isDisabled(), "Days after the event date cannot be picked");
      await page.getByRole("button", { name: "Today", exact: true }).click();
      assert.equal(await page.locator("input[name=deadline]").inputValue(), offset(0), "Apply by can be earlier than the event date");
      await page.locator("#max_members").fill("2");
      await page.locator("#owner_position_id").click();
      await page.getByRole("option").first().click();
      await page.locator("[role=combobox]").last().click();
      await page.getByRole("option").nth(1).click();
      await page.getByRole("button", { name: "Add position" }).click();
      await page.getByRole("button", { name: "Publish project" }).click();
      await page.waitForURL(/\/projects\/[0-9a-f-]{36}/, { timeout: 15_000 });
      await page.locator("header dl").waitFor();
      const f = await facts(page);
      assert.deepEqual(f.labels, ["Hackathon name", "Apply by", "Hackathon date", "Open seats", "Team size"]);
      assert.equal(f.values[0], "Picker Hack");
      assert.equal(f.values[1], shown(offset(0)));
      assert.equal(f.values[2], shown(offset(7)));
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
else console.log("\nAll project page scenarios passed.");
