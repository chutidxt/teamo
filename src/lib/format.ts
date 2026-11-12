export function fullName(p: { first_name: string | null; last_name: string | null } | null | undefined): string {
  return p ? `${p.first_name ?? ""} ${p.last_name ?? ""}`.trim() : "";
}
