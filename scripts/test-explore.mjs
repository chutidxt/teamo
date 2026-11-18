import assert from "node:assert/strict";
import { readAll, readRelated } from "../src/lib/supabase/read-related.ts";
import { recommendProjects } from "../src/lib/recommend.ts";

// A keyword hit and the best recommendation can both be beyond the API's first page.
const projects = Array.from({ length: 1001 }, (_, i) => ({
  id: String(i).padStart(4, "0"),
  title: i === 1000 ? "Boundary search hit" : "Project",
  typeName: "Personal Project",
  deadline: null,
  openPositions: [{ name: "Developer", skillIds: i === 1000 ? ["react"] : [] }],
}));
const projectCalls = [];
const allProjects = await readAll(async (from, to) => {
  projectCalls.push([from, to]);
  return { data: projects.slice(from, to + 1), error: null };
});
assert.equal(allProjects.length, 1001);
assert.deepEqual(projectCalls, [[0, 999], [1000, 1999]]);
assert.deepEqual(allProjects.filter(p => p.title.includes("Boundary")).map(p => p.id), ["1000"]);
assert.equal(recommendProjects(allProjects, ["react"])[0].project.id, "1000");

// Exclusion applications must also include their last page before ranking.
const excluded = await readAll(async (from, to) => ({
  data: projects.map(p => p.id).slice(from, to + 1), error: null,
}));
assert.equal(recommendProjects(allProjects.filter(p => !excluded.includes(p.id)), ["react"]).length, 0);

let exactCalls = 0;
assert.equal((await readAll(async (from, to) => {
  exactCalls += 1;
  return { data: projects.slice(0, 1000).slice(from, to + 1), error: null };
})).length, 1000);
assert.equal(exactCalls, 2, "An exact API page needs an empty terminal page");
assert.deepEqual(await readAll(async () => ({ data: [], error: null })), []);
await assert.rejects(readAll(async (from) => from === 0
  ? { data: projects.slice(0, 1000), error: null }
  : { data: null, error: { message: "private backend details" } }),
  { message: "Unable to load project details." });
console.log("PASS: root queries preserve >1,000 search/ranking/exclusion rows, exact page boundaries and safe later-page errors");
const ids = Array.from({ length: 201 }, (_, i) => String(i));
const calls = [];
const rows = await readRelated(ids, async (batch, from, to) => {
  calls.push({ batch, from, to });
  // A batch can have more than 1,000 child rows even below 1,000 projects.
  const all = batch.flatMap(id => Array.from({length: 13}, (_, i) => id+":"+i));
  return { data: all.slice(from, to+1), error: null };
});
assert.equal(rows.length, 2613);
assert.equal(new Set(rows).size, rows.length);
assert.ok(rows.includes("200:12"));
assert.ok(calls.every(c => c.batch.length <= 100 && c.to-c.from === 999));
assert.equal(calls.filter(c => c.from === 1000).length, 2);
assert.deepEqual(await readRelated([], () => { throw Error("must not query"); }), []);
await assert.rejects(readRelated(["1"], async () => ({data: null, error: {message: "private backend details"}})), {message: "Unable to load project details."});
console.log("PASS: related project queries batch IDs, preserve >1,000 child rows, handle empty sets and fail safely");
