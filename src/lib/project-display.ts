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
  const label = status === "OPEN" ? allFilled ? "All positions filled" : recruiting ? "Recruiting" : "No open positions" : statusLabels[status ?? ""] ?? "Status unavailable";
  return { isAccepting, openPositions, allFilled, recruiting, label };
}
