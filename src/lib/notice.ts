export type NoticeTone = "success" | "error";
export type Notice = { message: string; tone: NoticeTone };

const NOTICES = {
  "project-created": { message: "Project created.", tone: "success" },
  "project-updated": { message: "Project saved.", tone: "success" },
  "application-sent": { message: "Application sent.", tone: "success" },
  "logout-failed": { message: "We could not log you out. Please try again.", tone: "error" },
} as const satisfies Record<string, Notice>;

export const MESSAGES = {
  profileSaved: { message: "Profile saved.", tone: "success" },
  applicationAccepted: { message: "Application accepted.", tone: "success" },
  applicationRejected: { message: "Application rejected.", tone: "success" },
  applicationWithdrawn: { message: "Application withdrawn.", tone: "success" },
  applicationsClosed: { message: "Applications are now closed.", tone: "success" },
  applicationsReopened: { message: "Applications reopened.", tone: "success" },
  projectCompleted: { message: "Project marked as completed.", tone: "success" },
  projectCancelled: { message: "Project cancelled.", tone: "success" },
  copied: { message: "Copied.", tone: "success" },
} as const satisfies Record<string, Notice>;

export type NoticeKey = keyof typeof NOTICES;

export function withNotice(href: string, key: NoticeKey) {
  return `${href}${href.includes("?") ? "&" : "?"}notice=${key}`;
}

export function getNotice(value: unknown): Notice | null {
  return typeof value === "string" && value in NOTICES ? NOTICES[value as NoticeKey] : null;
}

const LEGACY_PARAMS: [name: string, value: string, notice: Notice][] = [
  ["password", "updated", { message: "Password updated. Log in with your new password.", tone: "success" }],
];

export function getLegacyNotice(name: string, value: string | null): Notice | null {
  return LEGACY_PARAMS.find(([n, v]) => n === name && v === value)?.[2] ?? null;
}
