import assert from "node:assert/strict";
import { isUuid } from "../src/lib/validation.ts";
import { isHttpLink, validateProject } from "../src/lib/project-validation.ts";
import { BIO_MAX, NAME_MAX, nameError } from "../src/lib/profile-validation.ts";
import { EMAIL_MAX, validEmail } from "../src/lib/auth-email.ts";
import { getProjectRecruitment, getRecruitingSwitchState, isOpenPosition } from "../src/lib/project-display.ts";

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
  title: "T", typeId: "type", description: "d", eventUrl: "", eventName: "", organizer: "", eventDate: "", prize: "", eventLocation: "", eventDescription: "",
  maxMembers: 2, deadline: "", ownerPositionId: "owner", plannedSeats: 2, today: "2026-11-15",
};
assert.equal(validateProject({ ...base, deadline: "2026-11-10", savedDeadline: "2026-11-10" }).deadline, undefined);
assert.equal(validateProject({ ...base, deadline: "2026-11-10" }).deadline, "Pick a date that isn't in the past.");
console.log("PASS: a saved past Apply by date may stay, a newly picked one may not");

assert.equal(validateProject({ ...base, eventDate: "2026-11-10", savedEventDate: "2026-11-10", deadline: "2026-11-10", savedDeadline: "2026-11-10" }).event_date, undefined);
assert.equal(validateProject({ ...base, eventDate: "2026-11-10" }).event_date, "Pick a date that isn't in the past.");
console.log("PASS: a saved past event date may stay, a newly picked one may not");

assert.equal(validateProject({ ...base, eventDescription: "x".repeat(500) }).event_description, undefined);
assert.equal(validateProject({ ...base, eventDescription: "x".repeat(501) }).event_description, "Keep this under 500 characters.");
console.log("PASS: the event description is optional and limited to 500 characters");

const APPLY_BY_NEEDED = "Set an Apply by date. It can be the event date.";
assert.equal(validateProject({ ...base, eventDate: "2026-11-30" }).deadline, APPLY_BY_NEEDED);
assert.equal(validateProject({ ...base, eventDate: "2026-11-30", deadline: "2026-11-30" }).deadline, undefined);
assert.equal(validateProject({ ...base, eventDate: "2026-11-30", deadline: "2026-11-20" }).deadline, undefined);
assert.equal(validateProject({ ...base, eventDate: "2026-11-30", deadline: "2026-12-01" }).deadline, "Apply by must be on or before the event date.");
assert.equal(validateProject({ ...base }).deadline, undefined);
console.log("PASS: an event date needs an Apply by date, a project without an event may leave it empty");

const today = "2026-11-15";
const seats = [{ required_count: 2, accepted_count: 1 }];
const state = (project, positions = seats) => getRecruitingSwitchState({ project_status: "OPEN", deadline: null, event_date: null, ...project }, positions, today);
assert.equal(state({}).accepting, true, "No dates: open until the owner closes it");
assert.equal(state({ event_date: "2026-11-10" }).accepting, true, "Only Apply by closes applications, not a passed event date");
assert.equal(state({ deadline: "2026-11-10" }).accepting, false);
assert.equal(state({ deadline: "2026-11-15" }).accepting, true, "The Apply by day itself is still open");
assert.equal(state({}, [{ required_count: 2, accepted_count: 2 }]).accepting, false, "A full team is closed");
assert.equal(state({ project_status: "CLOSED" }).accepting, false);
assert.equal(state({}).text, "People can apply until you close applications or the team is full.");
assert.equal(state({ deadline: "2026-11-20" }).text, "People can apply until the Apply by date.");
assert.deepEqual(state({ deadline: "2026-11-10" }).hints, ["Apply by date has passed. Update it to reopen."]);
assert.deepEqual(state({ event_date: "2026-11-10" }).hints, []);
console.log("PASS: the recruiting switch state follows the Apply by date, open seats and the owner's choice");

for (const link of ["https://example.com", "http://example.com/path?x=1", "HTTPS://EXAMPLE.COM"]) assert.equal(isHttpLink(link), true, link);
for (const link of ["http:example.com", "https:example.com", "ftp://example.com", "example.com", "javascript:alert(1)", ""]) assert.equal(isHttpLink(link), false, link);
assert.equal(nameError("a".repeat(NAME_MAX), "first name"), undefined, "A name of exactly the database limit is accepted");
assert.match(nameError("a".repeat(NAME_MAX + 1), "first name") ?? "", /under 100 characters/, "A name over the database limit gets its own message");
assert.equal(BIO_MAX, 500);
assert.equal(validEmail(`${"a".repeat(EMAIL_MAX - "@kmutt.ac.th".length)}@kmutt.ac.th`), true, "An email of exactly the database limit is accepted");
assert.equal(validEmail(`${"a".repeat(EMAIL_MAX)}@kmutt.ac.th`), false, "An email over the database limit is rejected");
console.log("PASS: link, name, bio and email limits match the database");
