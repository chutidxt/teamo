import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { existsSync } from "node:fs";
import { createServer } from "node:net";
import { setTimeout as delay } from "node:timers/promises";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";

// Local integration check only. Never reads cloud credentials or resets a database.
const api = "http://127.0.0.1:55321";
const app = "http://127.0.0.1:3012";
assert.ok(existsSync(".next/BUILD_ID"), "Run npm run build before this check.");
const local = JSON.parse(execFileSync(process.execPath, ["node_modules/supabase/dist/supabase.js", "status", "-o", "json"], {
  encoding: "utf8", stdio: ["ignore", "pipe", "ignore"],
}));
assert.equal(local.API_URL, api, "This check requires the teamo-local stack on port 55321.");
assert.ok(local.PUBLISHABLE_KEY && local.SERVICE_ROLE_KEY, "Local Supabase credentials are unavailable.");
const admin = createClient(api, local.SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
const run = randomUUID().slice(0, 8);
const users = [];
let projectId;
let web;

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
  data(await client.from("users").insert({ user_id: user.id, first_name: role, last_name: "Test", student_id: `qa-${role.slice(0, 2)}-${run}`,
    department_id: department.department_id, bio: `Private bio ${run}`, contact_info: `Private contact ${run}` }), "Create synthetic profile");
  const skill = data(await client.from("skills").select("skill_id").limit(1).single(), "Read onboarding skill");
  data(await client.rpc("set_my_skills", { p_skills: [{ skill_id: skill.skill_id, skill_level: "Beginner" }] }), "Complete skill onboarding");
  return { id: user.id, skillId: skill.skill_id, client, cookie: () => [...cookies].map(([name, value]) => `${name}=${value}`).join("; ") };
}

async function page(viewer, path) {
  const response = await fetch(app + path, { headers: viewer ? { cookie: viewer.cookie() } : {}, redirect: "manual", signal: AbortSignal.timeout(10_000) });
  return { response, html: (await response.text()).replace(/<!--[\s\S]*?-->/g, "") };
}

function homeSection(html, label) {
  const start = html.indexOf(`<section aria-labelledby="${label}"`);
  assert.ok(start >= 0, `Missing Home section: ${label}`);
  return html.slice(start, html.indexOf("</section>", start));
}

try {
  // Fail on an occupied port rather than testing somebody else's server.
  const port = createServer();
  port.listen(3012, "127.0.0.1");
  await once(port, "listening");
  await new Promise((resolve, reject) => port.close((error) => error ? reject(error) : resolve()));
  const owner = await account("owner");
  const applicant = await account("applicant");
  const other = await account("other");
  const roles = data(await owner.client.from("positions").select("position_id,position_name").order("position_name").limit(2), "Read reference positions");
  assert.equal(roles.length, 2, "Two reference positions are required.");
  const type = data(await owner.client.from("project_types").select("project_type_id").limit(1).single(), "Read reference type");
  const skill = data(await owner.client.from("skills").select("skill_id").neq("skill_id", applicant.skillId).limit(1).single(), "Read a different preferred skill");
  const title = `Application flow ${run}`;
  projectId = data(await owner.client.rpc("create_project", { p_title: title, p_project_type_id: type.project_type_id,
    p_max_members: 2, p_owner_position_id: roles[0].position_id,
    p_positions: [{ position_id: roles[1].position_id, required_count: 1, skill_ids: [skill.skill_id] }] }), "Create synthetic project");
  const position = data(await owner.client.from("project_positions").select("project_position_id")
    .eq("project_id", projectId).eq("position_id", roles[1].position_id).single(), "Read synthetic position");

  web = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", "3012"], {
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1", NEXT_PUBLIC_SUPABASE_URL: api, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: local.PUBLISHABLE_KEY },
    stdio: ["ignore", "ignore", "inherit"], windowsHide: true,
  });
  for (let attempt = 0; ; attempt++) {
    try { await fetch(app + "/login", { signal: AbortSignal.timeout(1_000) }); break; }
    catch (error) { if (attempt === 30 || web.exitCode !== null) throw error; await delay(250); }
  }
  const guest = await page(null, "/applications");
  assert.equal(guest.response.status, 307);
  assert.equal(new URL(guest.response.headers.get("location"), app).pathname, "/login");
  const emptyProjects = await page(applicant, "/my-projects");
  assert.equal(emptyProjects.response.status, 200);
  assert.ok(emptyProjects.html.includes("No projects yet"));

  const cardLabel = `aria-label="View project: ${title}"`;
  const explorePath = "/explore?q=" + encodeURIComponent(title);
  const explore = await page(applicant, explorePath);
  assert.equal(explore.response.status, 200);
  assert.ok(explore.html.includes(cardLabel) && explore.html.includes("1/2 members"));
  assert.ok((await page(applicant, explorePath + "&position=" + roles[1].position_id)).html.includes(cardLabel));
  assert.ok(!(await page(applicant, explorePath + "&position=" + roles[0].position_id)).html.includes(cardLabel), "Filled owner role must not advertise an open position");
  assert.ok((await page(applicant, explorePath + "&skill=" + skill.skill_id)).html.includes(cardLabel));
  assert.ok(!(await page(applicant, "/explore?q=unmatched-" + run)).html.includes(cardLabel));
  const counts = data(await applicant.client.from("project_applicant_counts").select("applicant_count").eq("project_id", projectId).maybeSingle(), "Read aggregate count");
  assert.equal(counts?.applicant_count ?? 0, 0, "Only pending applications count; the owner is not an applicant");
  const anonymous = createClient(api, local.PUBLISHABLE_KEY);
  assert.ok((await anonymous.from("project_applicant_counts").select("*")).error, "Anonymous users must not read counts");
  assert.ok(!explore.html.includes("Private bio " + run) && !explore.html.includes("Private contact " + run));
  console.log("PASS: Explore search, open-role/skill filters, complete member counts and aggregate privacy");

  const submit = (viewer) => viewer.client.rpc("submit_application", { p_project_position_id: position.project_position_id, p_message: "Synthetic introduction" });
  const recommendedHome = (await page(applicant, "/")).html;
  const picked = homeSection(recommendedHome, "picked-heading");
  assert.ok(picked.includes("<article") && !picked.includes("No open projects to recommend yet"), "Available projects produce recommendations before applying");
  assert.ok(!recommendedHome.includes(`Private contact ${run}`) && !recommendedHome.includes(`Private bio ${run}`));
  const first = data(await submit(applicant), "Apply without preferred skills");
  const pendingCount = data(await applicant.client.from("project_applicant_counts").select("applicant_count").eq("project_id", projectId).single(), "Read pending count");
  assert.equal(pendingCount.applicant_count, 1, "The new pending application is counted, the owner is not");
  const pendingHome = (await page(applicant, "/")).html;
  const recentHome = homeSection(pendingHome, "apps-heading");
  assert.ok(recentHome.includes(title) && recentHome.includes(">Pending<"));
  assert.ok(!homeSection(pendingHome, "picked-heading").includes(title), "Applied project is excluded from recommendations");
  const ownerHome = (await page(owner, "/")).html;
  assert.ok(ownerHome.includes("1 applicant is waiting for your decision"));
  assert.ok(ownerHome.includes(`/projects/${projectId}/manage`));
  console.log("PASS: Home recommendations, pending exclusion, recent applications, owner pending count and privacy");
  assert.equal((await submit(applicant)).error?.message, "ACTIVE_APPLICATION_EXISTS");
  assert.equal((await other.client.rpc("cancel_application", { p_application_id: first.application_id })).error?.message, "NOT_FOUND");
  data(await applicant.client.rpc("cancel_application", { p_application_id: first.application_id }), "Cancel own application");
  const application = data(await submit(applicant), "Reapply after cancellation");
  assert.notEqual(application.application_id, first.application_id);
  const history = data(await applicant.client.from("applications").select("application_status").eq("project_id", projectId), "Read application history");
  assert.deepEqual(history.map((row) => row.application_status).sort(), ["CANCELLED", "PENDING"]);
  const second = data(await submit(other), "Submit second application");
  assert.ok(!(await page(applicant, "/my-projects")).html.includes(title));
  assert.ok(!(await page(other, "/my-projects")).html.includes(title));
  assert.equal((await other.client.rpc("decide_application", { p_application_id: application.application_id, p_decision: "ACCEPTED" })).error?.message, "NOT_FOUND");
  assert.ok(!(await page(other, "/projects/" + projectId + "/manage")).html.includes("Synthetic introduction"));
  console.log("PASS: login, optional skills, duplicate prevention, cancellation history and owner authorization");

  data(await owner.client.rpc("decide_application", { p_application_id: application.application_id, p_decision: "ACCEPTED" }), "Accept applicant");
  assert.equal((await owner.client.rpc("decide_application", { p_application_id: second.application_id, p_decision: "ACCEPTED" })).error?.message, "POSITION_FULL");
  assert.equal((await owner.client.rpc("decide_application", { p_application_id: second.application_id, p_decision: "REJECTED", p_rejection_feedback: "  " })).error?.message, "VALIDATION_ERROR");
  data(await owner.client.rpc("decide_application", { p_application_id: second.application_id, p_decision: "REJECTED", p_rejection_feedback: "Synthetic feedback" }), "Reject with feedback");
  const state = data(await applicant.client.from("applications").select("application_status,accepted_at").eq("application_id", application.application_id).single(), "Read accepted application");
  assert.equal(state.application_status, "ACCEPTED");
  assert.ok(state.accepted_at);
  const acceptedHome = homeSection((await page(applicant, "/")).html, "apps-heading");
  assert.ok(acceptedHome.includes(title) && acceptedHome.includes("Accepted"));
  const rejectedHome = homeSection((await page(other, "/")).html, "apps-heading");
  assert.ok(rejectedHome.includes("Synthetic feedback") && rejectedHome.includes("Rejected") && !rejectedHome.includes("Not selected"));
  console.log("PASS: Home accepted/rejected application states and feedback");
  const mine = await page(applicant, "/my-projects");
  assert.ok(mine.html.includes(title) && mine.html.includes("2/2 members") && !mine.html.includes("Manage applications"));
  const details = await page(applicant, "/projects/" + projectId);
  assert.ok(details.html.includes("applicant Test") && details.html.includes("owner Test") && details.html.includes("View My Projects"));
  assert.ok(!details.html.includes(`Private contact ${run}`) && !details.html.includes(`Private bio ${run}`));
  assert.ok(!(await page(other, "/my-projects")).html.includes(title));
  assert.ok((await page(other, "/applications")).html.includes("Synthetic feedback"));
  assert.ok((await page(applicant, "/applications")).html.includes("Accepted on"));
  assert.ok(/^[0-9a-f-]{36}$/.test(projectId));
  execFileSync("docker", ["exec", "supabase_db_teamo-local", "psql", "-v", "ON_ERROR_STOP=1", "-U", "postgres", "-d", "postgres", "-c",
    `update public.projects set deadline = '2000-01-01' where project_id = '${projectId}'`], { stdio: ["ignore", "ignore", "inherit"] });
  assert.ok(!(await page(applicant, explorePath)).html.includes(cardLabel), "Past deadlines are hidden by default");
  assert.ok((await page(applicant, explorePath + "&closed=1")).html.includes(cardLabel), "Closed toggle includes expired projects");
  console.log("PASS: Explore deadline default and closed toggle");
  console.log("PASS: capacity, rejection feedback, accepted membership, public roster and private data isolation");
} finally {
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
