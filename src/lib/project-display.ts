export type ProjectStatusKind = "recruiting" | "closed" | "completed" | "cancelled" | "none";
type Availability = { position_status: string | null; remaining_count: number | null };
const statusLabels: Record<string, string> = { CLOSED: "Recruitment closed", COMPLETED: "Completed", CANCELLED: "Cancelled" };

export function isOpenPosition(position: Availability) {
  return position.position_status === "OPEN" && (position.remaining_count ?? 0) > 0;
}

export function getProjectRecruitment<T extends Availability>(project: { project_status: string | null; is_past_deadline: boolean | null }, positions: readonly T[]) {
  const isAccepting = project.project_status === "OPEN" && !project.is_past_deadline;
  const openPositions = positions.filter(isOpenPosition);
  const allFilled = positions.length > 0 && positions.every((position) => (position.remaining_count ?? 0) === 0);
  const recruiting = isAccepting && openPositions.length > 0;
  const status = project.project_status === "OPEN" && project.is_past_deadline ? "CLOSED" : project.project_status;
  const kind: ProjectStatusKind = status === "OPEN" ? allFilled ? "closed" : recruiting ? "recruiting" : "none"
    : status === "CLOSED" ? "closed" : status === "COMPLETED" ? "completed" : status === "CANCELLED" ? "cancelled" : "none";
  const label = status === "OPEN" ? allFilled ? "All positions filled" : recruiting ? "Recruiting" : "No open positions" : statusLabels[status ?? ""] ?? "Status unavailable";
  return { isAccepting, openPositions, allFilled, recruiting, label, kind };
}

export const NON_EVENT_TYPE = "Personal Project";

export function eventNoun(typeName: string | null | undefined) {
  const name = typeName?.trim();
  return name && name !== NON_EVENT_TYPE ? name : "Event";
}

export function hasEventDetails(project: { event_description: string | null; event_location: string | null; event_url: string | null }) {
  return Boolean(project.event_description?.trim() || project.event_location?.trim() || project.event_url);
}

export const CLOSED_TEXT = "Closed. People can't apply, but you can still review applications you already have.";

export function recruitingHints({ full, deadlinePassed }: { full: boolean; deadlinePassed: boolean }) {
  const hints: string[] = [];
  if (full) hints.push("All positions are filled.");
  if (deadlinePassed) hints.push("Apply by date has passed. Update it to reopen.");
  return hints;
}

export function getRecruitingSwitchState(
  project: { project_status: string | null; deadline: string | null; event_date: string | null },
  positions: readonly { required_count: number | null; accepted_count: number | null }[],
  today: string,
) {
  const switchable = project.project_status === "OPEN" || project.project_status === "CLOSED";
  const deadlinePassed = Boolean(project.deadline) && (project.deadline as string) < today;
  const eventPassed = Boolean(project.event_date) && (project.event_date as string) < today;
  const full = positions.length > 0 && positions.every((p) => (p.required_count ?? 0) <= (p.accepted_count ?? 0));
  const accepting = project.project_status === "OPEN" && !deadlinePassed && !full;
  const hints = switchable && !accepting ? recruitingHints({ full, deadlinePassed }) : [];
  const open = project.deadline ? "People can apply until the Apply by date." : "People can apply until you close applications or the team is full.";
  const text = hints.length > 0 ? hints.join(" ") : accepting ? open : CLOSED_TEXT;
  return { switchable, accepting, full, deadlinePassed, eventPassed, hints, text };
}
