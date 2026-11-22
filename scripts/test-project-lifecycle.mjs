import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

// Local integration checks only: never read cloud credentials or reset a database.
const api = "http://127.0.0.1:55321";
const local = JSON.parse(execFileSync(process.execPath, ["node_modules/supabase/dist/supabase.js", "status", "-o", "json"], {
  encoding: "utf8", stdio: ["ignore", "pipe", "ignore"],
}));
assert.equal(local.API_URL, api, "These checks require the teamo-local stack on port 55321.");
assert.ok(local.PUBLISHABLE_KEY && local.SERVICE_ROLE_KEY, "Local Supabase credentials are unavailable.");
const repositoryVersions = readdirSync(new URL("../supabase/migrations/", import.meta.url))
  .filter((name) => /^\d+_.+\.sql$/.test(name)).map((name) => name.split("_")[0]).sort();
const appliedVersions = execFileSync("docker", ["exec", "supabase_db_teamo-local", "psql", "-X", "-U", "postgres", "-d", "postgres", "-Atc",
  "select version from supabase_migrations.schema_migrations order by version"], { encoding: "utf8" }).trim().split(/\r?\n/);
assert.deepEqual(appliedVersions, repositoryVersions, "Local migrations differ from this checkout. Recover missing files or run npm run db:migrate; do not reset the database.");
console.log("PASS: local migration history matches repository versions");
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(api, local.SERVICE_ROLE_KEY, options);
const run = randomUUID().slice(0, 8);
const users = [];
const projects = [];
const failures = [];
let owner;
let applicants;
let roles;
let type;

function psql(statement) {
  try {
    execFileSync("docker", ["exec", "supabase_db_teamo-local", "psql", "-v", "ON_ERROR_STOP=1", "-U", "postgres", "-d", "postgres", "-c", statement],
      { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    return { error: null };
  } catch (error) { return { error: String(error.stderr ?? error.message) }; }
}

function data(response, task) {
  if (response.error) throw new Error(`${task}: ${response.error.message}`);
  return response.data;
}

async function account(role) {
  const email = `teamo-lifecycle-${role}-${run}@kmutt.ac.th`;
  const password = randomUUID();
  const { user } = data(await admin.auth.admin.createUser({ email, password, email_confirm: true }), "Create synthetic account");
  users.push(user.id);
  const client = createClient(api, local.PUBLISHABLE_KEY, options);
  data(await client.auth.signInWithPassword({ email, password }), "Sign in synthetic account");
  const department = data(await client.from("departments").select("department_id").limit(1).single(), "Read reference department");
  data(await client.from("users").insert({ user_id: user.id, first_name: role, last_name: "Lifecycle Test",
    student_id: `lc-${role}-${run}`, department_id: department.department_id }), "Create synthetic profile");
  return { id: user.id, client };
}

async function project() {
  const id = data(await owner.client.rpc("create_project", { p_title: `Lifecycle test ${run}`,
    p_project_type_id: type.project_type_id, p_max_members: 3, p_owner_position_id: roles[0].position_id,
    p_positions: [{ position_id: roles[1].position_id, required_count: 2, skill_ids: [] }] }), "Create synthetic project");
  projects.push(id);
  const position = data(await owner.client.from("project_positions").select("project_position_id")
    .eq("project_id", id).eq("position_id", roles[1].position_id).single(), "Read synthetic position");
  return { id, positionId: position.project_position_id };
}

const status = (viewer, id, value) => viewer.client.rpc("set_project_status", { p_project_id: id, p_status: value });
const readProject = async (id) => data(await owner.client.from("projects").select("*").eq("project_id", id).single(), "Read synthetic project");
async function edit(viewer, id, overrides = {}) {
  const saved = await readProject(id);
  return viewer.client.rpc("update_project", { p_project_id: id, p_title: saved.title,
    p_project_type_id: saved.project_type_id, p_max_members: saved.max_members,
    p_positions: [{ position_id: roles[0].position_id, required_count: 1, skill_ids: [] },
      { position_id: roles[1].position_id, required_count: 2, skill_ids: [] }],
    p_project_status: saved.project_status, p_deadline: saved.deadline, p_event_date: saved.event_date, ...overrides });
}

async function test(name, check) {
  try { await check(); console.log(`PASS: ${name}`); }
  catch (error) { failures.push(error); console.error(`FAIL: ${name}: ${error.message}`); }
}

try {
  owner = await account("owner");
  applicants = [await account("first"), await account("second")];
  roles = data(await owner.client.from("positions").select("position_id").order("position_name").limit(2), "Read reference positions");
  assert.equal(roles.length, 2, "Two reference positions are required.");
  type = data(await owner.client.from("project_types").select("project_type_id").limit(1).single(), "Read reference project type");
  const today = data(await owner.client.rpc("bangkok_today"), "Read Bangkok date");
  const past = new Date(Date.parse(`${today}T12:00:00Z`) - 86400000).toISOString().slice(0, 10);
  const future = new Date(Date.parse(`${today}T12:00:00Z`) + 10 * 86400000).toISOString().slice(0, 10);
  const later = new Date(Date.parse(`${today}T12:00:00Z`) + 11 * 86400000).toISOString().slice(0, 10);

  await test("direct authenticated status and capacity writes are denied", async () => {
    const p = await project();
    for (const value of ["CLOSED", "COMPLETED", "CANCELLED"]) {
      const response = await owner.client.from("projects").update({ project_status: value }).eq("project_id", p.id);
      assert.equal(response.error?.code, "42501", `Direct ${value} must require a project RPC`);
    }
    assert.equal((await readProject(p.id)).project_status, "OPEN");
    assert.equal((await owner.client.from("projects").update({ max_members: 1 }).eq("project_id", p.id)).error?.code, "42501");
    assert.equal((await owner.client.from("project_positions").update({ required_count: 3 }).eq("project_position_id", p.positionId)).error?.code, "42501");
    assert.equal((await owner.client.from("project_positions").insert({ project_id: p.id, position_id: roles[1].position_id, required_count: 1 })).error?.code, "42501");
  });

  await test("direct owner writes that bypass project RPC validation are denied", async () => {
    const p = await project();
    const before = await readProject(p.id);
    for (const change of [{ title: "Direct edit" }, { deadline: past }, { event_date: past }, { description: "Direct edit" }]) {
      const response = await owner.client.from("projects").update(change).eq("project_id", p.id);
      assert.equal(response.error?.code, "42501", `Direct update of ${Object.keys(change)[0]} must use update_project`);
    }
    const unchanged = await readProject(p.id);
    assert.equal(unchanged.title, before.title);
    assert.equal(unchanged.deadline, before.deadline);
    assert.equal((await owner.client.from("project_positions").update({ position_status: "CLOSED" }).eq("project_position_id", p.positionId)).error?.code, "42501");
    await owner.client.from("project_positions").delete().eq("project_position_id", p.positionId);
    assert.equal((await owner.client.from("project_positions").select("project_position_id").eq("project_position_id", p.positionId)).data?.length, 1);
    assert.equal((await owner.client.from("project_position_skills").insert({ project_position_id: p.positionId, skill_id: randomUUID() })).error?.code, "42501");
    assert.equal((await owner.client.from("users").update({ student_id: `changed-${run}` }).eq("user_id", owner.id)).error?.code, "42501");
  });

  await test("a team needs at least two people, even when the app is bypassed", async () => {
    const created = await owner.client.rpc("create_project", { p_title: `Lifecycle tiny ${run}`, p_project_type_id: type.project_type_id,
      p_max_members: 1, p_owner_position_id: roles[0].position_id, p_positions: [] });
    assert.equal(created.error?.message, "VALIDATION_ERROR");
    const p = await project();
    assert.match(psql(`update public.projects set max_members = 1 where project_id = '${p.id}'`).error ?? "", /VALIDATION_ERROR/);
    assert.equal(psql(`update public.projects set max_members = 3 where project_id = '${p.id}'`).error, null);
    assert.match(psql(`update public.projects set max_members = 5 where project_id = '${p.id}'`).error ?? "", /VALIDATION_ERROR/, "Openings must add up to the team size");
  });

  await test("an event date needs an Apply by date on or before it in both RPCs, even when the app is bypassed", async () => {
    const withEvent = (overrides = {}) => owner.client.rpc("create_project", { p_title: `Lifecycle event ${run}`,
      p_project_type_id: type.project_type_id, p_max_members: 3, p_owner_position_id: roles[0].position_id,
      p_positions: [{ position_id: roles[1].position_id, required_count: 2, skill_ids: [] }], p_event_date: future, ...overrides });
    assert.equal((await withEvent()).error?.message, "VALIDATION_ERROR");
    assert.equal((await withEvent({ p_deadline: later })).error?.message, "VALIDATION_ERROR", "Apply by cannot be after the event date");
    projects.push(data(await withEvent({ p_deadline: future }), "Create an event project with an Apply by date"));
    const p = await project();
    assert.equal((await edit(owner, p.id, { p_event_date: future })).error?.message, "VALIDATION_ERROR");
    assert.equal((await edit(owner, p.id, { p_event_date: future, p_deadline: later })).error?.message, "VALIDATION_ERROR", "Apply by cannot be after the event date");
    data(await edit(owner, p.id, { p_event_date: future, p_deadline: future }), "Save an event date with its Apply by date");
    const saved = await readProject(p.id);
    assert.equal(saved.event_date, future);
    assert.equal(saved.deadline, future);
    data(await edit(owner, p.id, { p_event_date: null, p_deadline: null }), "Clear both dates");
    assert.equal((await readProject(p.id)).deadline, null, "A project without an event may have no Apply by date");
  });

  await test("openings must add up to the team size in both RPCs, even when the app is bypassed", async () => {
    const short = await owner.client.rpc("create_project", { p_title: `Lifecycle short ${run}`, p_project_type_id: type.project_type_id,
      p_max_members: 4, p_owner_position_id: roles[0].position_id, p_positions: [{ position_id: roles[1].position_id, required_count: 2, skill_ids: [] }] });
    assert.equal(short.error?.message, "VALIDATION_ERROR", "Create with fewer openings than the team must fail");
    const p = await project();
    assert.equal((await edit(owner, p.id, { p_max_members: 4 })).error?.message, "VALIDATION_ERROR", "Raising the team without openings must fail");
    data(await edit(owner, p.id, { p_max_members: 4, p_positions: [{ position_id: roles[0].position_id, required_count: 1, skill_ids: [] },
      { position_id: roles[1].position_id, required_count: 3, skill_ids: [] }] }), "Raise the team and the openings together");
    assert.equal((await readProject(p.id)).max_members, 4);
  });

  await test("owners see private applicant details only while the application is pending or accepted", async () => {
    const p = await project();
    const applicant = applicants[1];
    const application = data(await applicant.client.rpc("submit_application", { p_project_position_id: p.positionId, p_message: "privacy check" }), "Apply");
    const privateRow = async () => data(await owner.client.from("users").select("bio, contact_info").eq("user_id", applicant.id), "Read applicant").length;
    assert.equal(await privateRow(), 1, "A pending applicant is visible to the owner");
    assert.equal(data(await owner.client.from("project_applicant_counts").select("applicant_count").eq("project_id", p.id).single(), "Count").applicant_count, 1, "Only the pending application is counted");
    data(await applicant.client.rpc("cancel_application", { p_application_id: application.application_id }), "Cancel");
    assert.equal(await privateRow(), 0, "A cancelled applicant's private details are hidden");
    assert.equal(data(await owner.client.from("public_profiles").select("first_name").eq("user_id", applicant.id), "Public profile").length, 1, "The public name stays visible");
    assert.equal(data(await owner.client.from("project_applicant_counts").select("project_id").eq("project_id", p.id), "Count after cancel").length, 0);

    const decided = async (decision) => {
      const q = await project();
      const app = data(await applicant.client.rpc("submit_application", { p_project_position_id: q.positionId, p_message: `privacy ${decision}` }), "Apply again");
      data(await owner.client.rpc("decide_application", { p_application_id: app.application_id, p_decision: decision,
        p_rejection_feedback: decision === "REJECTED" ? "Synthetic feedback" : null }), `Decide ${decision}`);
      return privateRow();
    };
    assert.equal(await decided("REJECTED"), 0, "A rejected applicant's private details are hidden");
    assert.equal(await decided("ACCEPTED"), 1, "An accepted member stays visible to the owner");
  });

  await test("skills change only through set_my_skills", async () => {
    const user = applicants[0];
    const skill = data(await user.client.from("skills").select("skill_id").limit(1).single(), "Read a skill");
    data(await user.client.rpc("set_my_skills", { p_skills: [{ skill_id: skill.skill_id, skill_level: "Beginner" }] }), "Set skills through the RPC");
    assert.equal((await user.client.from("user_skills").delete().eq("user_id", user.id)).error?.code, "42501", "Direct delete must be denied");
    assert.equal((await user.client.from("user_skills").insert({ user_id: user.id, skill_id: skill.skill_id, skill_level: "Advanced" })).error?.code, "42501", "Direct insert must be denied");
    assert.equal(data(await user.client.from("user_skills").select("skill_id").eq("user_id", user.id), "Read skills").length, 1);
    assert.equal((await user.client.rpc("set_my_skills", { p_skills: [] })).error?.message, "VALIDATION_ERROR", "At least one skill is required");
  });

  await test("only the owner may edit or change project status", async () => {
    const p = await project();
    assert.equal((await status(applicants[0], p.id, "COMPLETED")).error?.message, "NOT_FOUND");
    assert.equal((await edit(applicants[0], p.id, { p_title: "Unauthorized edit", p_project_status: "CLOSED" })).error?.message, "NOT_FOUND");
    assert.equal((await readProject(p.id)).project_status, "OPEN");
  });

  for (const [field, parameter, code] of [["deadline", "p_deadline", "DEADLINE_PASSED"], ["event_date", "p_event_date", "EVENT_PASSED"]]) {
    await test(`both RPCs reject reopening a passed ${field} and allow repairing it`, async () => {
      const p = await project();
      data(await status(owner, p.id, "CLOSED"), "Close synthetic project");
      assert.equal(psql(`alter table public.projects disable trigger require_apply_by_with_event_date; update public.projects set ${field} = '${past}' where project_id = '${p.id}'; alter table public.projects enable trigger require_apply_by_with_event_date`).error, null, "Set synthetic expired date");
      assert.equal((await status(owner, p.id, "OPEN")).error?.message, code);
      const saved = await readProject(p.id);
      assert.equal((await edit(owner, p.id, { p_title: "This edit must roll back", p_project_status: "OPEN" })).error?.message, code);
      const unchanged = await readProject(p.id);
      assert.equal(unchanged.project_status, "CLOSED");
      assert.equal(unchanged.title, saved.title, "Failed reopening must roll back the other edits");
      data(await edit(owner, p.id, { p_project_status: "OPEN", [parameter]: today, ...(field === "event_date" ? { p_deadline: today } : {}) }), "Repair date and reopen atomically");
      assert.equal((await readProject(p.id)).project_status, "OPEN");
    });
  }

  await test("both RPCs reject full reopening and Edit can add seats while reopening", async () => {
    const p = await project();
    for (const viewer of applicants) {
      const application = data(await viewer.client.rpc("submit_application", { p_project_position_id: p.positionId }), "Apply to fill synthetic project");
      data(await owner.client.rpc("decide_application", { p_application_id: application.application_id, p_decision: "ACCEPTED" }), "Fill synthetic project");
    }
    data(await status(owner, p.id, "CLOSED"), "Close full synthetic project");
    assert.equal((await status(owner, p.id, "OPEN")).error?.message, "POSITIONS_FULL");
    const saved = await readProject(p.id);
    assert.equal((await edit(owner, p.id, { p_title: "Full edit must roll back", p_project_status: "OPEN" })).error?.message, "POSITIONS_FULL");
    const unchanged = await readProject(p.id);
    assert.equal(unchanged.project_status, "CLOSED");
    assert.equal(unchanged.title, saved.title);
    data(await edit(owner, p.id, { p_project_status: "OPEN", p_max_members: 4,
      p_positions: [{ position_id: roles[0].position_id, required_count: 1, skill_ids: [] },
        { position_id: roles[1].position_id, required_count: 3, skill_ids: [] }] }), "Add vacancy and reopen atomically");
    assert.equal((await readProject(p.id)).project_status, "OPEN");
    const availability = data(await owner.client.from("position_availability").select("remaining_count")
      .eq("project_position_id", p.positionId).single(), "Read expanded position");
    assert.equal(availability.remaining_count, 1);
  });

  for (const value of ["COMPLETED", "CANCELLED"]) {
    await test(`${value} rejects every pending application and preserves accepted membership`, async () => {
      const p = await project();
      const pending = [];
      for (const viewer of applicants) pending.push(data(await viewer.client.rpc("submit_application", {
        p_project_position_id: p.positionId, p_message: "Synthetic lifecycle application",
      }), "Submit synthetic application"));
      data(await status(owner, p.id, value), "Finalize synthetic project");
      const rows = data(await owner.client.from("applications").select("user_id,application_status,rejection_feedback")
        .eq("project_id", p.id), "Read finalized applications");
      assert.equal(rows.filter((row) => row.application_status === "REJECTED").length, pending.length);
      const feedback = value === "COMPLETED" ? "This project was completed." : "This project was cancelled.";
      assert.ok(rows.filter((row) => row.user_id !== owner.id).every((row) => row.rejection_feedback === feedback));
      assert.equal(rows.find((row) => row.user_id === owner.id).application_status, "ACCEPTED");
      assert.equal((await status(owner, p.id, "OPEN")).error?.message, "PROJECT_FINAL");
      assert.ok((await edit(owner, p.id, { p_project_status: "OPEN" })).error, "Edit must not reopen a finalized project");
      data(await status(owner, p.id, value), "Repeat finalization safely");
      assert.equal((await applicants[0].client.rpc("submit_application", { p_project_position_id: p.positionId })).error?.message, "PROJECT_NOT_OPEN");
    });
  }
  for (const value of ["COMPLETED", "CANCELLED"]) {
    await test(`${value} projects are read-only through update_project and the content trigger`, async () => {
      const p = await project();
      data(await status(owner, p.id, value), "Finalize synthetic project");
      const before = await readProject(p.id);
      assert.equal((await edit(owner, p.id, { p_title: "Edit after finish" })).error?.message, "PROJECT_FINAL");
      assert.equal((await edit(owner, p.id, { p_project_status: value, p_max_members: before.max_members + 1 })).error?.message, "PROJECT_FINAL");
      assert.match(psql(`update public.projects set title = 'DB edit after finish' where project_id = '${p.id}'`).error ?? "", /PROJECT_FINAL/);
      assert.equal((await readProject(p.id)).title, before.title);
    });
  }
  assert.equal(failures.length, 0, `${failures.length} lifecycle check(s) failed.`);
} finally {
  // Delete only IDs allocated by this run, including when a check fails.
  const literal = (id) => { assert.match(id, /^[0-9a-f-]{36}$/); return `'${id}'`; };
  if (projects.length || users.length) {
    const ids = projects.map(literal).join(",");
    const sql = ["begin;", ...(projects.length ? [
      `delete from public.applications where project_id in (${ids});`,
      `delete from public.project_positions where project_id in (${ids});`,
      `delete from public.projects where project_id in (${ids});`,
    ] : []), ...(users.length ? [`delete from auth.users where id in (${users.map(literal).join(",")});`] : []), "commit;"].join(" ");
    execFileSync("docker", ["exec", "supabase_db_teamo-local", "psql", "-v", "ON_ERROR_STOP=1", "-U", "postgres", "-d", "postgres", "-c", sql], {
      stdio: ["ignore", "ignore", "inherit"],
    });
    console.log("Removed only synthetic lifecycle accounts and projects from this run.");
  }
}
