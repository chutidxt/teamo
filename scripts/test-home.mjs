import assert from "node:assert/strict";
import { recommendProjects } from "../src/lib/recommend.ts";
import { closesLabel, daysUntil, timeAgo } from "../src/lib/relative-time.ts";

const today = "2026-11-15";
const inDays = (n) => new Date(Date.parse(`${today}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const project = (id, typeName, days, positions) => ({
  id,
  typeName,
  deadline: days === null ? null : inDays(days),
  openPositions: positions.map(([name, ...skillIds]) => ({ name, skillIds })),
});
const ids = (result) => result.map((r) => r.project.id);

// Test case จาก docs/home-page.md (ผู้ใช้มี React, Node.js, Figma)
// Campus Connect: ตำแหน่ง UX/UI Designer เต็มแล้ว จึงไม่อยู่ใน openPositions
const sample = [
  project("campus-connect", "Hackathon", 3, [["Frontend Developer", "React", "Figma"], ["Backend Developer", "Node.js", "PostgreSQL"]]),
  project("future-learning-lab", "Hackathon", 2, [["ML Engineer", "Python", "PyTorch"], ["UX/UI Designer", "Figma"]]),
  project("data-for-good", "Competition", 6, [["Frontend Developer", "React"], ["Data Analyst", "Python", "SQL"]]),
  project("greentech-pitch", "Competition", 4, [["Full-stack Developer", "React", "Node.js"], ["UX/UI Designer", "Figma"]]),
  project("study-buddy-app", "Personal Project", 10, [["Mobile Dev", "Flutter", "Firebase"], ["UX/UI Designer", "Figma"]]),
  project("club-finder-bot", "Personal Project", 5, [["Backend Developer", "Node.js", "LINE API"]]),
];
const mySkills = ["React", "Node.js", "Figma"];
const result = recommendProjects(sample, mySkills);
assert.deepEqual(ids(result), ["campus-connect", "greentech-pitch", "club-finder-bot"]);
assert.deepEqual(result.map((r) => r.score), [3, 3, 1]);
assert.deepEqual(result[0].project.openPositions.map((p) => p.name), ["Frontend Developer", "Backend Developer"]);
console.log("PASS: sample test case picks Campus Connect, GreenTech Pitch, Club Finder Bot");

// ไม่มีโปรเจกต์ไหนตรง → 3 อันที่ปิดใกล้สุด (ไม่มี deadline ไว้ท้าย)
const none = recommendProjects([...sample, project("no-deadline", "Hackathon", null, [["Designer", "Blender"]])], ["Unity"]);
assert.deepEqual(ids(none), ["future-learning-lab", "campus-connect", "greentech-pitch"]);
assert.ok(none.every((r) => r.score === 0));
console.log("PASS: no matching skill falls back to the nearest deadlines");

// ประเภทหนึ่งไม่มีอันที่ตรง → เติมจากประเภทอื่นที่คะแนน ≥ 1 ก่อนอันที่คะแนน 0
const noPersonal = recommendProjects(sample, ["React"]);
assert.deepEqual(ids(noPersonal), ["campus-connect", "greentech-pitch", "data-for-good"]);
console.log("PASS: a type without matches is filled from other matching projects");

// น้อยกว่า 3 → คืนเท่าที่มี, ไม่มีตำแหน่งว่าง → ไม่แนะนำ
const few = recommendProjects([sample[0], project("full", "Hackathon", 1, [])], mySkills);
assert.deepEqual(ids(few), ["campus-connect"]);
assert.deepEqual(recommendProjects([], mySkills), []);
console.log("PASS: returns fewer than three when only a few projects qualify");

// มีมากกว่า 3 ประเภท → ใช้ 3 ประเภทที่โปรเจกต์อันดับดีที่สุด
const fourTypes = recommendProjects(
  [
    project("a", "Hackathon", 5, [["X", "React"]]),
    project("b", "Competition", 5, [["X", "React", "Figma"]]),
    project("c", "Personal Project", 5, [["X", "React", "Figma", "Node.js"]]),
    project("d", "Research", 1, [["X", "React", "Figma"]]),
    project("c2", "Personal Project", 2, [["X", "React", "Figma", "Node.js"]]),
  ],
  mySkills,
);
assert.deepEqual(ids(fourTypes), ["c2", "d", "b"]);
console.log("PASS: with more than three types, the three best-ranked types win");

assert.equal(daysUntil("2026-11-18", today), 3);
assert.equal(closesLabel("2026-11-15", today), "Closes today");
assert.equal(closesLabel("2026-11-16", today), "Closes tomorrow");
assert.equal(closesLabel("2026-11-20", today), "Closes in 5 days");
assert.equal(closesLabel("2026-11-29", today), "Closes in 14 days");
assert.equal(closesLabel("2026-11-30", today), "Closes 30 Nov");
assert.equal(closesLabel("2027-01-08", today), "Closes 8 Jan 2027");
assert.equal(closesLabel(null, today), null);
const now = new Date("2026-11-15T12:00:00Z");
assert.equal(timeAgo("2026-11-15T09:00:00Z", now), "3 hours ago");
assert.equal(timeAgo("2026-11-14T11:00:00Z", now), "yesterday");
assert.equal(timeAgo("2026-11-01T12:00:00Z", now), "2 weeks ago");
assert.equal(timeAgo("2026-11-15T11:59:30Z", now), "just now");
console.log("PASS: deadline and relative time labels");
