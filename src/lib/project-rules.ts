export const PROJECT_STATUSES = [
  "DRAFT",
  "OPEN",
  "FULL",
  "CLOSED",
  "COMPLETED",
  "CANCELLED",
] as const;

export const POSITION_STATUSES = ["OPEN", "FULL", "CLOSED"] as const;

export const APPLICATION_STATUSES = [
  "PENDING",
  "ACCEPTED",
  "REJECTED",
  "CANCELLED",
] as const;

export function isMemberLimitValid(
  maxMembers: number,
  requiredCounts: number[],
) {
  return (
    1 + requiredCounts.reduce((sum, count) => sum + count, 0) <= maxMembers
  );
}
