import assert from "node:assert/strict";
import { readRelated } from "../src/lib/supabase/read-related.ts";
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
