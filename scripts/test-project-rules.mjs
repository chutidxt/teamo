import assert from "node:assert/strict";
import { isUuid } from "../src/lib/validation.ts";
import { validateProject, REOPEN_DEADLINE, REOPEN_EVENT } from "../src/lib/project-validation.ts";
import { getProjectRecruitment, isOpenPosition } from "../src/lib/project-display.ts";

assert.ok(isUuid("12345678-1234-1234-1234-123456789abc"));
assert.ok(isUuid("ABCDEFAB-1234-1234-1234-ABCDEFABCDEF"));
for (const input of ["", "1234", " 12345678-1234-1234-1234-123456789abc", "12345678-1234-1234-1234-123456789abz", "12345678-1234-1234-1234-123456789abc;drop table users"]) {
  assert.equal(isUuid(input), false);
}
console.log("PASS: shared UUID validation rejects malformed input");

const project = { project_status: "OPEN", is_past_deadline: false };
const open = { position_status: "OPEN", remaining_count: 1, id: "original-position" };
assert.ok(isOpenPosition(open));
assert.equal(isOpenPosition({ ...open, remaining_count: null }), false);
assert.equal(isOpenPosition({ ...open, position_status: "CLOSED" }), false);
assert.equal(getProjectRecruitment(project, [open]).label, "Recruiting");
assert.equal(getProjectRecruitment(project, [open]).openPositions[0], open);
assert.equal(getProjectRecruitment(project, []).label, "No open positions");
assert.equal(getProjectRecruitment(project, [{ ...open, position_status: "CLOSED" }]).label, "No open positions");
assert.equal(getProjectRecruitment(project, [{ ...open, remaining_count: 0 }]).label, "All positions filled");
const expired = getProjectRecruitment({ ...project, is_past_deadline: true }, [open]);
assert.equal(expired.label, "Recruitment closed");
assert.equal(expired.isAccepting, false);
assert.equal(expired.recruiting, false);
for (const [status, label] of [["CLOSED", "Recruitment closed"], ["COMPLETED", "Completed"], ["CANCELLED", "Cancelled"], [null, "Status unavailable"]]) {
  const result = getProjectRecruitment({ ...project, project_status: status }, [open]);
  assert.equal(result.label, label);
  assert.equal(result.recruiting, false);
}
console.log("PASS: recruitment status preserves deadlines, full/closed positions and project states");

const base = {
  title: "T", typeId: "type", description: "d", eventUrl: "", eventName: "", organizer: "", eventDate: "", prize: "", eventLocation: "",
  maxMembers: 2, deadline: "", ownerPositionId: "owner", plannedSeats: 2, today: "2026-11-15",
};
assert.equal(validateProject({ ...base, deadline: "2026-11-10", savedDeadline: "2026-11-10" }).deadline, undefined);
assert.equal(validateProject({ ...base, deadline: "2026-11-10", savedDeadline: "2026-11-10", accepting: false }).deadline, undefined);
assert.equal(validateProject({ ...base, deadline: "2026-11-10", savedDeadline: "2026-11-10", accepting: true }).deadline, REOPEN_DEADLINE);
assert.equal(validateProject({ ...base, deadline: "2026-11-20", accepting: true }).deadline, undefined);
assert.equal(validateProject({ ...base, deadline: "", accepting: true }).deadline, undefined);
assert.equal(validateProject({ ...base, deadline: "2026-11-10" }).deadline, "Pick a date that isn't in the past.");
console.log("PASS: reopening a project needs a current Apply by date, saved past dates stay otherwise");

assert.equal(validateProject({ ...base, eventDate: "2026-11-10", savedEventDate: "2026-11-10", accepting: true }).event_date, REOPEN_EVENT);
assert.equal(validateProject({ ...base, eventDate: "2026-11-10", savedEventDate: "2026-11-10", accepting: false }).event_date, undefined);
assert.equal(validateProject({ ...base, eventDate: "2026-11-30", accepting: true }).event_date, undefined);
console.log("PASS: reopening a project also needs an event date that has not passed");
