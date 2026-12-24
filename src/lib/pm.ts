import { db } from "./db";
import { DEPARTMENT_LABELS, isoDate, ROLE_LABELS, roleLabel, type ProjectRoleKey } from "./shared";

export const COLUMNS = [
  ["name", "Name"], ["bsId", "BS ID"], ["project", "Project name"], ["role", "Role"],
  ["department", "Department"],
  ["start", "Start date"], ["last", "Project last date"], ["git", "Git link"], ["note", "Work description"],
] as const;

export type SortKey = (typeof COLUMNS)[number][0];
export type Filters = { q?: string; role?: string; project?: string; sort?: string; dir?: string };

/** One function for the table and the Excel file, so both have the same rows in the same order. */
export async function pmRows(f: Filters, history: boolean) {
  const entries = await db.projectEntry.findMany({
    where: {
      // the history table lists finished projects
      ...(history ? { projectArchivedAt: { not: null } } : { completedAt: null }),
      user: { archivedAt: null },
      projectRole: f.role && f.role in ROLE_LABELS ? (f.role as ProjectRoleKey) : undefined,
      projectNameKey: f.project || undefined,
    },
    include: { user: true },
    orderBy: [{ lastDate: "asc" }, { createdAt: "asc" }],
  });

  const q = f.q?.trim().toLowerCase();
  const rows = entries
    .filter((e) => !q || [e.user.fullName, e.user.bsId, e.projectName].some((s) => s.toLowerCase().includes(q)))
    .map((e) => ({
      id: e.id,
      userId: e.userId,
      projectArchived: Boolean(e.projectArchivedAt),
      projectKey: e.projectNameKey,
      startDate: e.startDate,
      lastDate: e.lastDate,
      name: e.user.fullName,
      bsId: e.user.bsId,
      project: e.projectName,
      role: roleLabel(e),
      department: DEPARTMENT_LABELS[e.department],
      start: isoDate(e.startDate),
      last: isoDate(e.lastDate),
      git: e.gitLink,
      note: e.note ?? "",
    }));

  const key = COLUMNS.find(([k]) => k === f.sort)?.[0] ?? "last";
  const sign = f.dir === "desc" ? -1 : 1;
  rows.sort((a, b) => sign * a[key].localeCompare(b[key], "en", { numeric: true }));

  // keep each person's projects together, placed where their first one sorts
  const people = new Map<string, typeof rows>();
  for (const row of rows) people.set(row.userId, [...(people.get(row.userId) ?? []), row]);
  return [...people.values()].flat();
}
