import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import * as projectValidation from "../src/lib/project-validation.ts";
import { randomUUID } from "node:crypto";

const { validateProject } = projectValidation;
import { isUuid } from "../src/lib/validation.ts";

// Exercise the real action with isolated database/storage boundaries.
const ownerId = "12345678-1234-1234-1234-123456789abc";
const projectId = "12345678-1234-1234-1234-123456789abd";
const positionId = "12345678-1234-1234-1234-123456789abe";
let project = { created_by: ownerId, image_url: null, event_date: null, deadline: null, project_status: "OPEN", event_description: "Keep these existing event details." };
let saved;
let uploads = 0;
let redirectedTo;
const client = {
  from(table) {
    let columns;
    return {
      select(value) { columns = value; return this; },
      eq() { return this; },
      async maybeSingle() {
        return { data: table === "projects"
          ? Object.fromEntries(columns.split(",").map((key) => [key.trim(), project[key.trim()]]))
          : { project_positions: { position_id: positionId } } };
      },
    };
  },
  async rpc(name, args) { assert.equal(name, "update_project"); saved = args; return { error: null }; },
};
const imports = {
  "next/cache": { revalidatePath() {} },
  "next/navigation": { RedirectType: { replace: "replace" }, redirect(url) { redirectedTo = url; throw new Error("REDIRECT"); } },
  "@/lib/auth": { requireProfile: async () => ({ user_id: ownerId }) },
  "@/lib/dates": { bangkokToday: () => "2026-11-15" },
  "@/lib/errors": { toEnglishError: () => "Please try again." },
  "@/lib/notice": null,
  "@/lib/project-validation": projectValidation,
  "@/lib/validation": { isUuid },
  "@/lib/storage/image-field": {
    async prepareImage() { uploads++; return { url: null, uploadedUrl: null }; },
    async finishImage() {}, async undoPreparedImage() {},
  },
  "@/lib/supabase/server": { createClient: async () => client },
};
function load(path) {
  const module = { exports: {} };
  const code = ts.transpileModule(readFileSync(new URL(path, import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  vm.runInNewContext(code, { module, exports: module.exports, require(name) {
    assert.ok(name in imports, `Unexpected dependency: ${name}`);
    return imports[name];
  } });
  return module.exports;
}
imports["@/lib/project-form-data"] = load("../src/lib/project-form-data.ts");
imports["@/lib/project-origin"] = load("../src/lib/project-origin.ts");
imports["@/lib/notice"] = load("../src/lib/notice.ts");
const { editProject, editProjectFrom } = load("../src/app/(main)/projects/[id]/edit/actions.ts");
const form = new FormData();
for (const [key, value] of Object.entries({ title: "Updated title", description: "Project description", project_type_id: projectId,
  max_members: "2", event_name: "Event", event_description: "About the event", positions: JSON.stringify([{ position_id: positionId, required_count: 2, skill_ids: [] }]) })) form.set(key, value);
await assert.rejects(editProject(projectId, {}, form), /REDIRECT/);
assert.equal(saved.p_event_description, "About the event", "The event description comes from the form");
assert.equal(redirectedTo, `/projects/${projectId}?notice=project-updated`);
for (const [from, expected] of [["manage", `/projects/${projectId}/manage?notice=project-updated`], ["explore", `/projects/${projectId}?from=explore&notice=project-updated`], ["https://evil.example", `/projects/${projectId}?notice=project-updated`]]) {
  await assert.rejects(editProjectFrom(projectId, from, {}, form), /REDIRECT/);
  assert.equal(redirectedTo, expected, `saving after coming from ${from}`);
}
form.set("event_description", "Updated description");
await assert.rejects(editProject(projectId, {}, form), /REDIRECT/);
assert.equal(saved.p_event_description, "Updated description", "Editing the description saves the new text");
form.set("event_description", "x".repeat(501));
assert.equal((await editProject(projectId, {}, form)).fieldErrors?.event_description, "Keep this under 500 characters.", "A description over 500 characters is rejected");
form.set("event_description", "   ");
await assert.rejects(editProject(projectId, {}, form), /REDIRECT/);
assert.equal(saved.p_event_description, undefined, "A blank description is cleared");
form.delete("event_name");
form.delete("event_description");
await assert.rejects(editProject(projectId, {}, form), /REDIRECT/);
assert.equal(saved.p_event_description, undefined, "Removing the event section clears its description too");
const statusAfterSave = async (stored, fields = {}) => {
  const original = project;
  project = { ...project, ...stored };
  const data = new FormData();
  for (const [key, value] of form.entries()) data.set(key, value);
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  await assert.rejects(editProject(projectId, {}, data), /REDIRECT/);
  project = original;
  return saved.p_project_status;
};
const pastDay = "2026-11-10";
assert.equal(await statusAfterSave({ project_status: "OPEN" }), "OPEN", "An open project without dates stays open");
assert.equal(await statusAfterSave({ project_status: "OPEN" }, { deadline: "2026-11-20", event_date: "2026-11-30" }), "OPEN", "Future dates keep an open project open");
assert.equal(await statusAfterSave({ project_status: "OPEN", deadline: pastDay }, { deadline: pastDay }), "OPEN", "Saving never closes a project because its Apply by date passed");
assert.equal(await statusAfterSave({ project_status: "OPEN", deadline: pastDay, event_date: pastDay }, { deadline: pastDay, event_date: pastDay }), "OPEN", "Saving never closes a project because its dates passed");
assert.equal(await statusAfterSave({ project_status: "OPEN", deadline: pastDay }, { deadline: "2026-11-20" }), "OPEN", "Picking a new future Apply by date keeps it open");
assert.equal(await statusAfterSave({ project_status: "CLOSED" }, { deadline: "2026-11-20", event_date: "2026-11-30" }), "CLOSED", "Saving never reopens a closed project");
assert.equal(await statusAfterSave({ project_status: "CLOSED" }, { project_status: "OPEN" }), "CLOSED", "A forged status in the form is ignored");
assert.equal(await statusAfterSave({ project_status: "COMPLETED" }, { project_status: "OPEN" }), "COMPLETED", "A finished project keeps its status");
const withoutApplyBy = new FormData();
for (const [key, value] of form.entries()) withoutApplyBy.set(key, value);
withoutApplyBy.set("event_date", "2026-11-30");
assert.equal((await editProject(projectId, {}, withoutApplyBy)).fieldErrors?.deadline, "Set an Apply by date. It can be the event date.", "An event date needs an Apply by date");
withoutApplyBy.set("deadline", "2026-11-25");
await assert.rejects(editProject(projectId, {}, withoutApplyBy), /REDIRECT/);
const skillId = randomUUID();
const secondPosition = randomUUID();
const withSkills = (ownerSeats) => JSON.stringify([
  { position_id: positionId, required_count: ownerSeats, skill_ids: [skillId] },
  { position_id: secondPosition, required_count: 4 - ownerSeats, skill_ids: [skillId] },
]);
form.set("max_members", "4");
form.set("positions", withSkills(1));
await assert.rejects(editProject(projectId, {}, form), /REDIRECT/);
assert.deepEqual([...saved.p_positions.find((p) => p.position_id === positionId).skill_ids], [], "A one-seat owner position cannot carry recommended skills");
assert.deepEqual([...saved.p_positions.find((p) => p.position_id === secondPosition).skill_ids], [skillId], "Other positions keep their skills");
form.set("positions", withSkills(2));
await assert.rejects(editProject(projectId, {}, form), /REDIRECT/);
assert.deepEqual([...saved.p_positions.find((p) => p.position_id === positionId).skill_ids], [skillId], "An owner position with two seats keeps its skills");
project = { ...project, created_by: projectId };
saved = undefined;
const before = uploads;
assert.ok((await editProject(projectId, {}, form)).error);
assert.equal(saved, undefined);
assert.equal(uploads, before, "Non-owners cannot upload images or change the project");
console.log("PASS: edit preserves omitted event details, clears removed events and rejects non-owners before writes");
