export const ROLE_LABELS = {
  FRONTEND: "Frontend",
  BACKEND: "Backend",
  FULL_STACK: "Full-stack",
  TESTING: "Testing",
  AI_ML: "AI/ML",
  UI_UX: "UI/UX",
  OTHER: "Other",
} as const;

export const DEPARTMENT_LABELS = { SBU: "SBU", TRAINEE: "Trainee", LND: "L&D", OTHER: "Other" } as const;
export type DepartmentKey = keyof typeof DEPARTMENT_LABELS;

export type ProjectRoleKey = keyof typeof ROLE_LABELS;
export const roleLabel = (e: { projectRole: ProjectRoleKey; roleText: string | null }) => e.roleText ?? ROLE_LABELS[e.projectRole];

export const EMAIL_DOMAIN = (process.env.ALLOWED_EMAIL_DOMAIN || "brainstation-23.com").toLowerCase();

export const nameKey = (name: string) => name.trim().toLowerCase();

/** "BS Tracker", "bs-tracker" and "bstracker" are one name, so it cannot be created twice. */
export const looseKey = (name: string) => nameKey(name).replace(/[\s._-]+/g, "");

export type KnownName = { key: string; name: string; finished?: boolean; mine?: boolean };

/** A moment's date (YYYY-MM-DD) in Bangladesh. */
export const dayOf = (moment: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(moment);

export const today = () => dayOf(new Date());

/** True when a finished entry ended because its date passed, not because someone closed it early. */
export const endedByDate = (e: { completedAt: Date | null; lastDate: Date }) => !!e.completedAt && dayOf(e.completedAt) > e.lastDate.toISOString().slice(0, 10);

/** Date-only columns are stored as midnight UTC. */
export const isoDate = (d: Date) => d.toISOString().slice(0, 10);

export const formatDateTime = (d: Date) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", dateStyle: "medium", timeStyle: "short" }).format(d);

export function dueState(lastDate: Date): "passed" | "soon" | "ok" {
  const days = (lastDate.getTime() - Date.parse(`${today()}T00:00:00Z`)) / 86_400_000;
  return days < 0 ? "passed" : days <= 7 ? "soon" : "ok";
}
