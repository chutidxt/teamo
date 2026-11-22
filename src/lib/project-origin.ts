export type ProjectOrigin = "home" | "explore" | "my-projects" | "applications" | "manage";

const origins: ProjectOrigin[] = ["home", "explore", "my-projects", "applications", "manage"];

export function parseOrigin(value: unknown): ProjectOrigin | null {
  return typeof value === "string" && (origins as string[]).includes(value) ? (value as ProjectOrigin) : null;
}

export function projectHref(projectId: string, from: ProjectOrigin) {
  return `/projects/${projectId}?from=${from}`;
}

export function backTarget(projectId: string, from: ProjectOrigin | null, isOwner: boolean): { origin: ProjectOrigin; href: string; label: string } {
  const origin = from ?? (isOwner ? "my-projects" : "explore");
  switch (origin) {
    case "home": return { origin, href: "/", label: "← Home" };
    case "explore": return { origin, href: "/explore", label: "← Explore" };
    case "applications": return { origin, href: "/applications", label: "← My Applications" };
    case "manage": return { origin, href: `/projects/${projectId}/manage`, label: "← Manage project" };
    default: return { origin, href: "/my-projects", label: "← My Projects" };
  }
}

export function detailHref(projectId: string, from: ProjectOrigin | null) {
  return from ? projectHref(projectId, from) : `/projects/${projectId}`;
}

export function editBack(projectId: string, from: ProjectOrigin | null) {
  return from === "manage"
    ? { href: `/projects/${projectId}/manage`, label: "← Manage project" }
    : { href: detailHref(projectId, from), label: "← Back to project" };
}
