// Browser test for the owner-only "Manage Project" page (/projects/[id]/manage).
//
// What it checks, with synthetic accounts and one synthetic project:
//   - content and permissions (header card, tab badge, switch, filters, skill lines, owner-only access)
//   - layout at phone (375px), tablet (768px) and desktop (1280px): no sideways scroll, badge wording,
//     End-project buttons (stacked on phones, right-aligned from 640px), team tab layout, bottom-sheet drawer
//   - behaviour: profile drawer, Accept / Reject (with required reason), full position notice,
//     reviewed rows, Team tab, Accepting-applications switch, End-project confirmations and cancelling the project
//
// Run:  npm run build && npm run test:manage-ui
// Needs: local Supabase (npm run db:start), Google Chrome installed, and a build newer than your last source edit.
// Never touches cloud credentials and removes only the rows it created.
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
const port = 3013;
const app = `http://127.0.0.1:${port}`;
const NAVY = "rgb(16, 31, 51)";
const DANGER = "rgb(185, 28, 28)";
const GRAY_BG = "rgb(245, 245, 244)";
const viewports = [
  { name: "phone 375px", width: 375, height: 800 },
  { name: "tablet 768px", width: 768, height: 1000 },
  { name: "desktop 1280px", width: 1280, height: 900 },
];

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

async function account(role, skills = []) {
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
  data(await client.from("users").insert({ user_id: user.id, first_name: role, last_name: "Test", student_id: `qa-${role.slice(0, 2)}-${run}`,
    department_id: department.department_id, bio: `Private bio ${run}`, contact_info: `Private contact ${run}` }), "Create synthetic profile");
  // Onboarding needs at least one skill, so accounts without a chosen set get any one.
  if (skills.length === 0) skills = [data(await client.from("skills").select("skill_id").limit(1).single(), "Read onboarding skill").skill_id];
  data(await client.rpc("set_my_skills", { p_skills: skills.map((skill_id) => ({ skill_id, skill_level: "Beginner" })) }), "Complete skill onboarding");
  return { id: user.id, name: `${role} Test`, client, cookies: () => [...cookies].map(([name, value]) => ({ name, value, url: app })) };
}

async function scenario(name, fn) {
  try { await fn(); console.log(`PASS: ${name}`); }
  catch (error) { failures++; console.log(`FAIL: ${name}\n      ${String(error.message).split("\n").slice(0, 4).join("\n      ")}`); }
}

let ownerRef;
const ownerClient = () => ownerRef.client;
const status = async (applicationId) => data(await ownerClient().from("applications").select("application_status,rejection_feedback").eq("application_id", applicationId).single(), "Read application");
const projectStatus = async () => data(await ownerClient().from("projects").select("project_status").eq("project_id", projectId).single(), "Read project").project_status;

async function open(viewer, viewport, path = `/projects/${projectId}/manage`) {
  const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, reducedMotion: "reduce" });
  if (viewer) await context.addCookies(viewer.cookies());
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  page.errors = [];
  page.on("pageerror", (error) => page.errors.push(error.message));
  const response = await page.goto(app + path, { waitUntil: "networkidle" });
  return { context, page, response };
}

const card = (page, name) => page.locator("li").filter({ has: page.getByRole("button", { name: `View ${name}'s profile` }) });
const pill = (page, label) => page.getByRole("button", { name: new RegExp(`^${label}`) });
const overflowX = (page) => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
const bg = (locator) => locator.evaluate((el) => getComputedStyle(el).backgroundColor);
const color = (locator) => locator.evaluate((el) => getComputedStyle(el).color);

try {
  const probe = createServer();
  probe.listen(port, "127.0.0.1");
  await once(probe, "listening");
  await new Promise((resolve, reject) => probe.close((error) => error ? reject(error) : resolve()));

  // ---- Seed: owner + 5 applicants, 2 recommended skills on position 1, 1 on position 2 -----------------
  const owner = await account("owner");
  const skills = data(await owner.client.from("skills").select("skill_id").order("skill_name").limit(3), "Read reference skills").map((s) => s.skill_id);
  assert.equal(skills.length, 3, "Three reference skills are required.");
  const [s1, s2, s3] = skills;
  ownerRef = owner;
  const ann = await account("ann", [s1, s2]);   // P1: matches 2/2
  const bob = await account("bob", [s1, s3]);   // P1: matches 1/2, 1 other skill
  const cat = await account("cat", [s2, s3]);   // P2: matches 0/1, 2 other skills
  const dan = await account("dan", [s1, s2, s3]); // P2: matches 1/1, 2 other skills
  const eve = await account("eve", [s1]);       // P2: rejected before the UI is opened
  const outsider = await account("outsider");
  const roles = data(await owner.client.from("positions").select("position_id,position_name").order("position_name").limit(3), "Read reference positions");
  assert.equal(roles.length, 3, "Three reference positions are required.");
  const type = data(await owner.client.from("project_types").select("project_type_id").limit(1).single(), "Read reference type");
  const title = `Manage UI ${run}`;
  projectId = data(await owner.client.rpc("create_project", { p_title: title, p_project_type_id: type.project_type_id,
    p_max_members: 4, p_owner_position_id: roles[0].position_id, p_description: "Synthetic project for the manage page UI test.",
    p_positions: [
      { position_id: roles[1].position_id, required_count: 1, skill_ids: [s1, s2] },
      { position_id: roles[2].position_id, required_count: 2, skill_ids: [s1] },
    ] }), "Create synthetic project");
  const slot = async (positionId) => data(await owner.client.from("project_positions").select("project_position_id").eq("project_id", projectId).eq("position_id", positionId).single(), "Read position").project_position_id;
  const [p1, p2] = [await slot(roles[1].position_id), await slot(roles[2].position_id)];
  const apply = async (viewer, positionId) => data(await viewer.client.rpc("submit_application", { p_project_position_id: positionId, p_message: `Intro from ${viewer.name} ${run}` }), "Apply").application_id;
  const ids = { ann: await apply(ann, p1), bob: await apply(bob, p1), cat: await apply(cat, p2), dan: await apply(dan, p2), eve: await apply(eve, p2) };
  data(await owner.client.rpc("decide_application", { p_application_id: ids.eve, p_decision: "REJECTED", p_rejection_feedback: `Synthetic reason ${run}` }), "Reject eve before the UI test");

  web = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)], {
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1", NEXT_PUBLIC_SUPABASE_URL: api, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: local.PUBLISHABLE_KEY },
    stdio: ["ignore", "ignore", "inherit"], windowsHide: true,
  });
  for (let attempt = 0; ; attempt++) {
    try { await fetch(app + "/login", { signal: AbortSignal.timeout(1_000) }); break; }
    catch (error) { if (attempt === 40 || web.exitCode !== null) throw error; await delay(250); }
  }
  browser = await chromium.launch({ channel: "chrome", headless: true });

  for (const viewport of viewports) {
    const phone = viewport.width < 640;
    const wide = viewport.width >= 1024;
    const { context, page } = await open(owner, viewport);
    const label = (text) => `${text} [${viewport.name}]`;

    await scenario(label("summary card shows the project, team count and owner links"), async () => {
      await page.getByRole("heading", { name: title }).waitFor();
      assert.equal(await page.getByRole("link", { name: "View project" }).getAttribute("href"), `/projects/${projectId}?from=manage`);
      assert.equal(await page.getByRole("link", { name: "Edit project" }).getAttribute("href"), `/projects/${projectId}/edit?from=manage`);
      const text = await page.locator("main").innerText();
      assert.match(text, /Team\s*1 \/ 4/);
      assert.match(text, /owner Test/);
      assert.ok(!(await overflowX(page)), "page scrolls sideways");
      assert.deepEqual(page.errors, []);
    });

    await scenario(label("tab badge: number only below 1024px, '4 pending' on desktop"), async () => {
      const badge = page.locator("#tab-applicants span[aria-label]");
      assert.equal(await badge.getAttribute("aria-label"), "4 pending applications");
      assert.equal((await badge.innerText()).trim(), wide ? "4 pending" : "4");
      assert.equal(await page.locator("#tab-team span[aria-label]").count(), 0, "Team tab must not carry a badge");
    });

    await scenario(label("switch shows Open and the filters sit on one line"), async () => {
      const toggle = page.getByRole("switch");
      assert.equal(await toggle.getAttribute("aria-checked"), "true");
      assert.equal((await toggle.locator("xpath=preceding-sibling::span").innerText()).trim(), "Open");
      const tops = [];
      for (const name of ["Pending", "Accepted", "Rejected", "All"]) tops.push(Math.round((await pill(page, name).boundingBox()).y));
      assert.equal(new Set(tops).size, 1, `filters wrap onto several lines: ${tops}`);
      assert.equal(await pill(page, "Pending").getAttribute("aria-pressed"), "true");
      // The pills look ~32-38px tall; an invisible overlay (::after) lifts the tap area to 44px or more.
      for (const name of ["Pending", "Accepted", "Rejected", "All"]) {
        const tap = await pill(page, name).evaluate((el) => parseFloat(getComputedStyle(el, "::after").height));
        assert.ok(tap >= 44, `${name} pill has only ${tap}px of tap area`);
      }
      const names = await Promise.all(["Pending", "Accepted", "Rejected", "All"].map((n) => pill(page, n).innerText()));
      assert.deepEqual(names.map((n) => n.replace(/\s+/g, " ")), ["Pending 4", "Accepted 0", "Rejected 1", "All"]);
      await page.getByText("Accept or reject them here.").waitFor();
      assert.equal(await page.getByText(/waiting for your decision/).count(), 0, "no separate 'waiting' text next to the filters");
    });

    await scenario(label("applicant cards: Introduction, skill lines, Reject and Accept"), async () => {
      const lines = { ann: ["2/2 matching skills", null], bob: ["1/2 matching skills", "· 1 other skill"], cat: ["0/1 matching skills", "· 2 other skills"], dan: ["1/1 matching skills", "· 2 other skills"] };
      for (const [who, [match, others]] of Object.entries(lines)) {
        const text = await card(page, `${who} Test`).innerText();
        assert.ok(text.includes("Introduction") && text.includes(`Intro from ${who} Test ${run}`), `${who}: Introduction block`);
        assert.ok(text.includes(match), `${who}: "${match}" in "${text.replace(/\n/g, " | ")}"`);
        if (others) assert.ok(text.includes(others), `${who}: "${others}"`);
        else assert.ok(!text.includes("other skill"), `${who}: no 'other skill' text`);
        assert.ok(!text.includes("more"), `${who}: the old "+N more" badge is gone`);
        const reject = card(page, `${who} Test`).getByRole("button", { name: "Reject", exact: true });
        const accept = card(page, `${who} Test`).getByRole("button", { name: "Accept", exact: true });
        assert.equal(await bg(reject), "rgb(255, 255, 255)", "Reject is a neutral outline");
        assert.equal(await bg(accept), "rgb(255, 84, 23)", "Accept is the primary orange");
        assert.ok((await reject.boundingBox()).height >= 44 && (await accept.boundingBox()).height >= 44, "decision buttons are 44px tall");
      }
      const heads = await page.locator("section[aria-labelledby^=pos-] > header").allInnerTexts();
      assert.equal(heads.length, 2);
      assert.ok(heads[0].includes(roles[2].position_name) && heads[0].includes("Needs 2 more") && heads[0].includes("0 of 2 filled"), `most missing first: ${heads[0].replace(/\n/g, " | ")}`);
      assert.ok(heads[1].includes(roles[1].position_name) && heads[1].includes("Needs 1 more"), `then fewer missing: ${heads[1].replace(/\n/g, " | ")}`);
      assert.ok(!heads[1].includes("filled"), "a one-seat position does not repeat 'Needs 1 more' as '0 of 1 filled'");
      assert.ok(!heads.join(" ").includes("No recommended skills"), "no 'No recommended skills' label");
      assert.equal(await page.getByText("This position is full.").count(), 0, "no full notice while seats are open");
      assert.equal(await page.getByText("Full", { exact: true }).count(), 0);
    });

    await scenario(label("position headers: name and 'Needs N more' pill share one row, nothing overflows"), async () => {
      const headers = page.locator("section[aria-labelledby^=pos-] > header");
      assert.equal(await headers.count(), 2);
      for (let i = 0; i < 2; i++) {
        const header = headers.nth(i);
        const title = await header.locator("h2").boundingBox();
        const pillBox = await header.getByText(/^Needs \d more$/).boundingBox();
        const card = await header.boundingBox();
        assert.ok(Math.abs(title.y + title.height / 2 - (pillBox.y + pillBox.height / 2)) < 40, `pill sits on the title row (title y ${Math.round(title.y)}, pill y ${Math.round(pillBox.y)})`);
        assert.ok(pillBox.height < 36, "pill stays on one line");
        assert.ok(pillBox.x + pillBox.width <= card.x + card.width + 1, "pill stays inside the card");
        assert.ok(pillBox.x > title.x + 40, "pill is to the right of the name");
      }
    });

    await scenario(label("End this project card: gray, navy complete, red outline cancel, aligned"), async () => {
      const zone = page.locator('section[aria-labelledby="end-title"]');
      assert.equal(await bg(zone), GRAY_BG);
      const complete = zone.getByRole("button", { name: "Mark as completed" });
      const cancel = zone.getByRole("button", { name: "Cancel project" });
      assert.equal(await bg(complete), NAVY);
      assert.equal(await color(cancel), DANGER);
      assert.equal(await bg(cancel), "rgb(255, 255, 255)");
      const [z, a, b] = [await zone.boundingBox(), await complete.boundingBox(), await cancel.boundingBox()];
      if (phone) {
        assert.ok(Math.abs(a.x - b.x) < 2 && b.y < a.y, "buttons stack, the darker Mark as completed last");
        assert.ok(a.width > z.width * 0.85 && b.width > z.width * 0.85, "buttons use the full width");
      } else {
        assert.ok(Math.abs(a.y - b.y) < 2 && b.x < a.x, "buttons share a row, the darker Mark as completed last");
        assert.ok(z.x + z.width - (a.x + a.width) < 24, "buttons are right-aligned");
        assert.ok(b.x > z.x + z.width / 2, "buttons sit in the right half");
      }
    });

    await scenario(label("Team tab: owner row, summary box placement and open seats"), async () => {
      await page.locator("#tab-team").click();
      await page.locator("#panel-team").waitFor({ state: "visible" });
      const panel = page.locator("#panel-team");
      const text = await panel.innerText();
      assert.match(text, /1\s*of 4 members/);
      assert.match(text, /1 seat/);
      assert.match(text, /2 seats/);
      assert.equal(await panel.locator("li").filter({ hasText: "owner Test" }).getByRole("button").count(), 0, "owner row is not a button");
      const summary = await panel.getByLabel("Team summary").boundingBox();
      const list = await panel.locator("ul").last().boundingBox();
      if (wide) assert.ok(summary.x > list.x + list.width - 2, "summary sits to the right of the list");
      else assert.ok(summary.y < list.y, "summary sits above the list");
      assert.ok(!(await overflowX(page)));
    });
    await page.locator("#tab-applicants").click();

    if (phone) {
      await scenario(label("profile drawer is a bottom sheet with owner-only details"), async () => {
        await card(page, "ann Test").getByRole("button", { name: "View ann Test's profile" }).click();
        const dialog = page.getByRole("dialog");
        await dialog.waitFor();
        const box = await dialog.boundingBox();
        assert.ok(Math.abs(box.width - viewport.width) < 2, "sheet spans the screen width");
        assert.ok(Math.abs(box.y + box.height - viewport.height) < 2, "sheet is anchored to the bottom");
        assert.ok(box.y > 0, "sheet leaves the top of the page visible");
        const text = await dialog.innerText();
        for (const part of ["Introduction", "Skills", "About", "Contact", `Private bio ${run}`, `Private contact ${run}`]) assert.ok(text.includes(part), `drawer shows ${part}`);
        const reject = dialog.getByRole("button", { name: "Reject", exact: true });
        assert.ok((await reject.boundingBox()).y + 44 <= viewport.height, "decision buttons are on screen");
        await page.keyboard.press("Escape");
        await dialog.waitFor({ state: "detached" });
        assert.ok(await page.evaluate(() => document.activeElement?.getAttribute("aria-label") === "View ann Test's profile"), "focus returns to the card");
      });
    }
    await context.close();
  }

  await scenario("only the owner can open the manage page", async () => {
    const guest = await open(null, viewports[2]);
    assert.equal(new URL(guest.page.url()).pathname, "/login", "guests go to login");
    await guest.context.close();
    const stranger = await open(outsider, viewports[2]);
    const body = await stranger.page.content();
    assert.ok(body.includes("Page not found"), "a signed-in non-owner sees the not-found page");
    assert.ok(!body.includes(title) && !body.includes(`Intro from ann Test ${run}`), "no project or applicant data leaks");
    await stranger.context.close();
    const applicant = await open(ann, viewports[2]);
    assert.ok((await applicant.page.content()).includes("Page not found"), "an applicant sees the not-found page");
    await applicant.context.close();
  });

  await scenario("project page: back link and header buttons follow where you came from", async () => {
    const detail = `/projects/${projectId}`;
    const check = async (viewer, query, backText, backHref, absent = [], present = []) => {
      const { context: ctx, page: pg } = await open(viewer, viewports[2], detail + query);
      await pg.getByRole("heading", { name: title }).waitFor();
      const back = pg.locator("section > div").first().getByRole("link");
      assert.equal((await back.innerText()).trim(), backText, `back label for "${query}"`);
      assert.equal(await back.getAttribute("href"), backHref, `back href for "${query}"`);
      const header = pg.getByRole("complementary", { name: "Project summary" });
      for (const name of absent) assert.equal(await header.getByRole("link", { name }).count(), 0, `"${name}" is hidden for "${query}"`);
      for (const name of present) assert.equal(await header.getByRole("link", { name }).count(), 1, `"${name}" is shown for "${query}"`);
      await ctx.close();
    };
    await check(owner, "?from=manage", "← Manage project", `${detail}/manage`, [/^Manage project/], ["Edit project"]);
    await check(owner, "?from=my-projects", "← My Projects", "/my-projects", [], [/^Manage project/, "Edit project"]);
    await check(owner, "", "← My Projects", "/my-projects", [], [/^Manage project/]);
    await check(owner, "?from=https://evil.example", "← My Projects", "/my-projects", [], [/^Manage project/]);
    await check(ann, "?from=applications", "← My Applications", "/applications", ["View applications"]);
    await check(ann, "?from=explore", "← Explore", "/explore", [], ["View applications"]);
    await check(ann, "", "← Explore", "/explore", [], ["View applications"]);
  });

  await scenario("entry links carry where they start from (Manage and My Projects)", async () => {
    const { context: ctx, page: pg } = await open(owner, viewports[2]);
    await pg.getByRole("link", { name: "View project" }).click();
    await pg.waitForURL(new RegExp(`/projects/${projectId}\\?from=manage$`));
    await pg.getByRole("link", { name: "← Manage project" }).click();
    await pg.waitForURL(new RegExp(`/projects/${projectId}/manage$`));
    await pg.goto(app + "/my-projects", { waitUntil: "networkidle" });
    const link = pg.getByRole("link", { name: new RegExp(`View project for ${title}`) });
    assert.match(await link.getAttribute("href"), new RegExp(`/projects/${projectId}\\?from=my-projects$`));
    await ctx.close();
  });

  await scenario("Edit and Apply: back links follow where you came from", async () => {
    const edit = `/projects/${projectId}/edit`;
    const apply = `/projects/${projectId}/apply`;
    const backOf = async (viewer, path, name) => {
      const { context: ctx, page: pg } = await open(viewer, viewports[2], path);
      const link = pg.getByRole("link", { name });
      await link.first().waitFor();
      const out = [(await link.first().innerText()).trim(), await link.first().getAttribute("href")];
      await ctx.close();
      return out;
    };
    assert.deepEqual(await backOf(owner, `${edit}?from=manage`, /Manage project/), ["← Manage project", `/projects/${projectId}/manage`]);
    assert.deepEqual(await backOf(owner, `${edit}?from=my-projects`, /Back to project/), ["← Back to project", `/projects/${projectId}?from=my-projects`]);
    assert.deepEqual(await backOf(owner, `${edit}?from=https://evil.example`, /Back to project/), ["← Back to project", `/projects/${projectId}`]);
    assert.deepEqual(await backOf(outsider, `${apply}?from=explore`, /Back to project/), ["Back to project", `/projects/${projectId}?from=explore`]);
    assert.deepEqual(await backOf(outsider, apply, /Back to project/), ["Back to project", `/projects/${projectId}`]);
  });

  await scenario("Edit and Apply are reached with the right origin and saving returns to Manage", async () => {
    const { context: ctx, page: pg } = await open(owner, viewports[2]);
    await pg.getByRole("link", { name: "Edit project" }).click();
    await pg.waitForURL(new RegExp(`/projects/${projectId}/edit\\?from=manage$`));
    await pg.getByRole("button", { name: /Save changes/ }).waitFor();
    assert.equal(await pg.getByRole("switch").count(), 0, "Edit has no recruiting switch; it lives on Manage");
    await pg.getByRole("button", { name: /Save changes/ }).click();
    await pg.waitForURL(new RegExp(`/projects/${projectId}/manage$`));
    await pg.goto(app + `/projects/${projectId}?from=explore`, { waitUntil: "networkidle" });
    await ctx.close();
    const { context: c2, page: p2 } = await open(outsider, viewports[2], `/projects/${projectId}?from=explore`);
    await p2.getByRole("link", { name: /Apply for a position/ }).click();
    await p2.waitForURL(new RegExp(`/projects/${projectId}/apply\\?from=explore$`));
    await p2.getByRole("link", { name: "Back to project" }).click();
    await p2.waitForURL(new RegExp(`/projects/${projectId}\\?from=explore$`));
    await c2.close();
  });

  // ---- Behaviour on desktop (state changes from here on) ---------------------------------------------
  const { context, page } = await open(owner, viewports[2]);

  await scenario("filters: Accepted empty state, Rejected row with chevron, All lists everyone", async () => {
    await pill(page, "Accepted").click();
    await page.getByText("No accepted applicants yet").waitFor();
    await pill(page, "Rejected").click();
    await page.getByText("Declined. The applicant can see your reason.").waitFor();
    const row = page.getByRole("button", { name: "View eve Test's profile" });
    assert.match(await row.innerText(), /Rejected\s*›/, "reviewed rows end with a chevron");
    assert.equal(await page.getByText("Reject", { exact: true }).count(), 0, "no decision buttons on reviewed rows");
    await pill(page, "All").click();
    for (const who of ["ann", "bob", "cat", "dan", "eve"]) await page.getByRole("button", { name: `View ${who} Test's profile` }).waitFor();
    await pill(page, "Pending").click();
  });

  await scenario("reviewed row opens the drawer with the rejection reason; Escape returns focus", async () => {
    await pill(page, "Rejected").click();
    const trigger = page.getByRole("button", { name: "View eve Test's profile" });
    await trigger.click();
    const dialog = page.getByRole("dialog");
    await dialog.waitFor();
    const text = await dialog.innerText();
    assert.ok(text.includes(`Synthetic reason ${run}`), "reason is visible to the owner");
    assert.ok(text.includes("You rejected this application."));
    assert.equal(await dialog.getByRole("button", { name: "Accept", exact: true }).count(), 0);
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "detached" });
    assert.ok(await page.evaluate(() => document.activeElement?.getAttribute("aria-label") === "View eve Test's profile"), "focus returns to the row");
    await pill(page, "Pending").click();
  });

  await scenario("drawer on a pending applicant: details, decision bar, close button", async () => {
    await card(page, "dan Test").getByRole("button", { name: "View dan Test's profile" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.waitFor();
    const text = await dialog.innerText();
    for (const part of ["Introduction", "Skills", "About", "Contact", `Private bio ${run}`, `Private contact ${run}`]) assert.ok(text.includes(part), `drawer shows ${part}`);
    await dialog.getByRole("button", { name: "Reject", exact: true }).waitFor();
    await dialog.getByRole("button", { name: "Accept", exact: true }).waitFor();
    const box = await dialog.boundingBox();
    assert.ok(box.width <= 460 && box.x + box.width >= 1270, "desktop drawer is a side panel on the right");
    await dialog.getByRole("button", { name: "Close profile" }).click();
    await dialog.waitFor({ state: "detached" });
  });

  await scenario("unsent feedback survives tabs and its leave warning stays visible outside the hidden applicants panel", async () => {
    const dan = card(page, "dan Test");
    await dan.getByRole("button", { name: "Reject", exact: true }).click();
    await dan.getByLabel(/Reason for rejecting/).fill("Unsent feedback draft");
    await page.locator("#tab-team").click();
    await page.getByRole("link", { name: "View project", exact: true }).click();
    const warning = page.getByRole("alertdialog", { name: "Discard your feedback?" });
    await warning.waitFor({ state: "visible" });
    await warning.getByRole("button", { name: "Keep editing" }).click();
    assert.ok(page.url().includes("/manage"));
    await page.locator("#tab-applicants").click();
    assert.equal(await dan.getByLabel(/Reason for rejecting/).inputValue(), "Unsent feedback draft");
    await dan.getByLabel(/Reason for rejecting/).fill("");
    await dan.getByRole("button", { name: "Go back" }).click();
  });

  await scenario("accepting fills the position: Full badge, one notice, no Accept for others", async () => {
    const ann_ = card(page, "ann Test");
    await ann_.getByRole("button", { name: "Accept", exact: true }).click();
    await page.getByText("Accept ann Test into your team?").waitFor();
    await ann_.getByRole("button", { name: "Confirm accept" }).click();
    await ann_.waitFor({ state: "detached" });
    assert.equal((await status(ids.ann)).application_status, "ACCEPTED");
    await page.getByRole("button", { name: /^Pending 3/ }).waitFor();
    assert.match(await pill(page, "Accepted").innerText(), /1/);
    assert.equal((await page.locator("#tab-applicants span[aria-label]").innerText()).trim(), "3 pending");
    const section = page.locator("section").filter({ has: page.getByRole("heading", { name: roles[1].position_name }) });
    const full = section.getByText("Full", { exact: true });
    assert.equal(await bg(full), GRAY_BG, "Full badge is gray");
    const order = await page.locator("section[aria-labelledby^=pos-] h2").allInnerTexts();
    assert.deepEqual(order, [roles[2].position_name, roles[1].position_name], "the position that still needs people stays above the full one");
    assert.equal(await section.getByText("This position is full. You can still reject pending applications.").count(), 1, "one notice per full position");
    const bobCard = card(page, "bob Test");
    assert.equal(await bobCard.getByRole("button", { name: "Accept", exact: true }).count(), 0, "bob cannot be accepted into a full position");
    await bobCard.getByRole("button", { name: "Reject", exact: true }).waitFor();
    assert.equal(await page.getByText("This position is full.").count(), 1, "the notice is not repeated per applicant");
  });

  await scenario("rejecting needs a reason, can be cancelled, then saves the reason", async () => {
    const bob_ = card(page, "bob Test");
    await bob_.getByRole("button", { name: "Reject", exact: true }).click();
    await page.getByText("Reject bob Test?").waitFor();
    await bob_.getByRole("button", { name: "Reject applicant" }).click();
    await delay(400);
    assert.equal((await status(ids.bob)).application_status, "PENDING", "empty reason must not reject");
    await bob_.getByRole("button", { name: "Go back" }).click();
    await page.getByText("Reject bob Test?").waitFor({ state: "detached" });
    await bob_.getByRole("button", { name: "Reject", exact: true }).click();
    await bob_.getByLabel(/Reason for rejecting/).fill(`Not a fit ${run}`);
    await bob_.getByRole("button", { name: "Reject applicant" }).click();
    await bob_.waitFor({ state: "detached" });
    const saved = await status(ids.bob);
    assert.equal(saved.application_status, "REJECTED");
    assert.equal(saved.rejection_feedback, `Not a fit ${run}`);
    await page.getByRole("button", { name: /^Pending 2/ }).waitFor();
    assert.match(await pill(page, "Rejected").innerText(), /2/);
    assert.equal(await page.getByText("This position is full.").count(), 0, "notice disappears when nobody is pending there");
  });

  await scenario("Team tab lists the accepted member and opens their profile", async () => {
    await page.locator("#tab-team").click();
    const panel = page.locator("#panel-team");
    assert.match(await panel.innerText(), /2\s*of 4 members/);
    assert.match(await page.locator("main").innerText(), /Team\s*2 \/ 4/);
    await panel.getByRole("button", { name: "View ann Test's profile" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.waitFor();
    assert.ok((await dialog.innerText()).includes("ann Test is on your team."));
    assert.equal(await dialog.getByRole("button", { name: "Reject", exact: true }).count(), 0, "no decision buttons for members");
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "detached" });
    await page.locator("#tab-applicants").click();
  });

  await scenario("Accepting applications switch: confirm to close, reopen directly", async () => {
    const toggle = page.getByRole("switch");
    const word = () => toggle.locator("xpath=preceding-sibling::span").innerText();
    await toggle.click();
    const dialog = page.getByRole("alertdialog");
    await dialog.getByText("Close applications?").waitFor();
    await dialog.getByRole("button", { name: "Keep open" }).click();
    await dialog.waitFor({ state: "detached" });
    assert.equal(await projectStatus(), "OPEN");
    await toggle.click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Close applications" }).click();
    await page.getByText("Closed", { exact: true }).waitFor();
    assert.equal(await projectStatus(), "CLOSED");
    assert.equal(await toggle.getAttribute("aria-checked"), "false");
    assert.equal((await word()).trim(), "Closed");
    await toggle.click();
    await page.getByText("Open", { exact: true }).waitFor();
    assert.equal(await projectStatus(), "OPEN");
  });

  await scenario("End this project: both buttons ask first (navy / red confirm) and the way back changes nothing", async () => {
    const zone = page.locator('section[aria-labelledby="end-title"]');
    await zone.getByRole("button", { name: "Mark as completed" }).click();
    let dialog = page.getByRole("alertdialog");
    await dialog.getByText("Mark as completed?").waitFor();
    assert.ok((await dialog.innerText()).includes("2 pending applications will be rejected automatically."), "dialog states the pending count");
    assert.equal(await bg(dialog.getByRole("button", { name: "Mark as completed" })), NAVY);
    const confirm = dialog.getByRole("button", { name: "Mark as completed" });
    const dismiss = dialog.getByRole("button", { name: "Cancel", exact: true });
    assert.ok((await dismiss.boundingBox()).y < (await confirm.boundingBox()).y, "Cancel sits above the confirm button");
    await dismiss.click();
    await dialog.waitFor({ state: "detached" });
    await zone.getByRole("button", { name: "Cancel project" }).click();
    dialog = page.getByRole("alertdialog");
    await dialog.getByText("Cancel this project?").waitFor();
    assert.equal(await bg(dialog.getByRole("button", { name: "Cancel project" })), DANGER, "cancel confirm is solid red");
    await dialog.getByRole("button", { name: "Keep project" }).waitFor();
    await page.keyboard.press("Escape");
    await delay(300);
    assert.equal(await projectStatus(), "OPEN", "nothing changed without a confirm");
  });

  await scenario("cancelling the project rejects pending applicants and locks the page", async () => {
    const zone = page.locator('section[aria-labelledby="end-title"]');
    await zone.getByRole("button", { name: "Cancel project" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Cancel project" }).click();
    await page.getByText("This project is cancelled.").waitFor();
    assert.equal(await projectStatus(), "CANCELLED");
    for (const who of ["cat", "dan"]) {
      const saved = await status(ids[who]);
      assert.equal(saved.application_status, "REJECTED");
      assert.equal(saved.rejection_feedback, "This project was cancelled.");
    }
    assert.equal(await page.getByRole("switch").count(), 0, "no switch on an ended project");
    assert.equal(await page.getByText(/status and decisions are locked/).count(), 1, "the ended notice appears exactly once");
    const badge = page.locator("h1").locator("xpath=preceding-sibling::div[1]").getByText("Cancelled", { exact: true });
    assert.equal(await color(badge), DANGER, "Cancelled badge is red");
    assert.equal(await badge.locator("svg").count(), 1, "Cancelled badge carries an icon, not only color");
    assert.match(await page.getByText(/This project is cancelled\./).first().evaluate((el) => getComputedStyle(el.closest("div")).borderColor), /oklab|rgb/, "notice has its own tinted border");
    assert.equal(await page.getByText("End this project").count(), 0, "no End project card on an ended project");
    assert.equal(await page.getByText(/This project has ended/).count(), 0, "no second ended message above the list");
    await pill(page, "Pending").click();
    await page.getByText("No one is waiting for your decision").waitFor();
    assert.equal(await page.getByText("Accept or reject them here.").count(), 0, "no 'accept or reject' hint over an empty Pending list");
    await pill(page, "All").click();
    assert.equal(await page.getByRole("button", { name: "Accept", exact: true }).count(), 0, "decisions are locked");
    assert.equal(await page.getByRole("button", { name: "Reject", exact: true }).count(), 0, "decisions are locked");
    assert.deepEqual(page.errors, []);
  });
  await context.close();
} finally {
  await browser?.close();
  if (web && web.exitCode === null) {
    const stopped = once(web, "exit");
    web.kill();
    await stopped;
  }
  // Delete only identifiers allocated by this run, including on a failed assertion.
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
else console.log("\nAll manage-page scenarios passed.");
