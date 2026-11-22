import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import ts from "typescript";
import { createClient } from "@supabase/supabase-js";
import * as reads from "../src/lib/supabase/read-related.ts";
import * as format from "../src/lib/format.ts";
import * as validation from "../src/lib/validation.ts";
import * as display from "../src/lib/project-display.ts";
import * as recommend from "../src/lib/recommend.ts";
import * as relativeTime from "../src/lib/relative-time.ts";

// Exercise the actual Server Components against the SDK's HTTP boundary, with
// the configured 1,000-row ceiling and synthetic rows (no database writes).
const projects = Array.from({ length: 1001 }, (_, i) => ({
  project_id: String(i).padStart(4, "0"), title: i === 1000 ? "Boundary hit" : "Project",
  project_status: "OPEN", is_past_deadline: false, created_by: "owner", created_at: "2026-01-01",
  deadline: null, type_name: "Personal Project", max_members: 3,
}));
const availability = projects.map(p => ({
  project_id: p.project_id, project_position_id: p.project_id, position_id: "developer",
  position_name: "Developer", position_status: "OPEN", accepted_count: 0, remaining_count: 1,
}));
const positions = availability.map(p => ({ ...p,
  project_position_skills: p.project_id === "1000" ? [{ skill_id: "react", skills: { skill_name: "React" } }] : [],
}));
const applications = projects.map(p => ({ application_id: p.project_id, project_id: p.project_id }));
const pending = projects.map(p => ({ application_id: p.project_id,
  project_positions: { projects: { project_id: "owned", title: "Owned project", created_by: "viewer" } },
}));
const imports = {
  "@/lib/supabase/read-related": reads, "@/lib/format": format, "@/lib/validation": validation,
  "@/lib/project-display": display, "@/lib/recommend": recommend, "@/lib/relative-time": relativeTime,
  "@/lib/auth": { getCurrentUserId: async () => "viewer", requireProfile: async () => ({ user_id: "viewer", first_name: "Test" }) },
  // Photo filtering has its own test (test:storage); here it passes URLs through.
  "@/lib/storage/r2": { trustedImageUrl: (url) => url ?? null },
};
const require = createRequire(import.meta.url);

async function renderPage(file, params = {}, { exclude = false, fail = () => false } = {}) {
  const queries = [];
  const supabase = createClient("https://example.invalid", "synthetic-anon-key", {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: async (input) => {
      const url = new URL(input);
      const table = url.pathname.split("/").at(-1);
      const select = url.searchParams.get("select");
      const from = Number(url.searchParams.get("offset") ?? 0);
      const to = from + Math.min(Number(url.searchParams.get("limit") ?? 1000), 1000);
      queries.push(url);
      if (fail({ table, select, from })) return new Response(JSON.stringify({ message: "private database details" }), { status: 500 });
      let rows = table === "project_summaries" ? projects
        : table === "position_availability" ? availability
        : table === "project_positions" ? positions
        : table === "user_skills" ? [{ skill_id: "react", skills: { skill_name: "React" } }]
        : table === "applications" ? select === "project_id" ? exclude ? applications : []
          : select.includes("applied_at") ? [] : pending
        : [];
      const batch = url.searchParams.get("project_id");
      if (batch?.startsWith("in.(")) {
        const ids = new Set(batch.slice(4, -1).split(","));
        rows = rows.filter(row => ids.has(row.project_id));
      }
      return new Response(JSON.stringify(rows.slice(from, to)), { headers: { "Content-Type": "application/json" } });
    } },
  });
  const code = ts.transpileModule(readFileSync(new URL(file, import.meta.url), "utf8"), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  }).outputText;
  const exports = {};
  new Function("require", "exports", code)((name) => {
    if (name === "react/jsx-runtime") return require(name);
    if (name === "@/lib/supabase/server") return { createClient: async () => supabase };
    if (name === "next/link") return "Link";
    if (imports[name]) return imports[name];
    if (name.startsWith("@/components/")) return new Proxy({}, { get: (_, key) => key });
    throw new Error(`Unexpected import: ${name}`);
  }, exports);
  return { tree: await exports.default({ searchParams: Promise.resolve(params) }), queries };
}

function elements(tree, type) {
  if (Array.isArray(tree)) return tree.flatMap(child => elements(child, type));
  if (!tree?.props) return [];
  return [...(tree.type === type ? [tree] : []), ...elements(tree.props.children, type)];
}
const exploreFile = "../src/app/(main)/explore/page.tsx";
const homeFile = "../src/app/(main)/page.tsx";
for (const sort of ["latest", "deadline"]) {
  const result = await renderPage(exploreFile, { q: "Boundary", sort });
  assert.deepEqual(elements(result.tree, "ProjectCard").map(e => e.props.project.id), ["1000"]);
  assert.ok(result.queries.filter(q => q.pathname.endsWith("project_summaries"))
    .every(q => q.searchParams.get("order").endsWith("project_id.asc")));
}
const lastPage = await renderPage(exploreFile, { page: "84" });
assert.equal(elements(lastPage.tree, "ProjectCard").length, 5);
assert.equal(elements(lastPage.tree, "Pagination")[0].props.totalPages, 84);

const home = await renderPage(homeFile);
assert.equal(elements(home.tree, "ProjectCard")[0].props.project.id, "1000");
assert.ok(home.queries.filter(q => q.pathname.endsWith("project_summaries"))
  .every(q => q.searchParams.get("order") === "project_id.asc"));
assert.ok(home.queries.filter(q => q.pathname.endsWith("applications") && !q.searchParams.get("select").includes("applied_at"))
  .every(q => q.searchParams.get("order") === "application_id.asc"));
const pendingBanner = elements(home.tree, "section").find(e => e.props["aria-label"] === "Applicants waiting for your decision");
assert.ok(JSON.stringify(pendingBanner).includes("1001"), "Pending totals include the second page");
const excluded = await renderPage(homeFile, {}, { exclude: true });
assert.equal(elements(excluded.tree, "ProjectCard").length, 0);

for (const file of [exploreFile, homeFile]) {
  const failed = await renderPage(file, {}, { fail: q => q.table === "project_summaries" && q.from === 1000 });
  assert.equal(elements(failed.tree, "ProjectCard").length, 0);
  assert.ok(JSON.stringify(failed.tree).includes("load"));
  assert.ok(!JSON.stringify(failed.tree).includes("private database details"));
}
const failedExclusions = await renderPage(homeFile, {}, {
  exclude: true, fail: q => q.table === "applications" && q.select === "project_id" && q.from === 1000,
});
assert.equal(elements(failedExclusions.tree, "ProjectCard").length, 0);
console.log("PASS: Explore/Home page queries preserve >1,000 projects, exclusions and pending totals, stable ordering and safe later-page errors");
