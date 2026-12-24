import type { ProjectRole } from "../generated/prisma/enums";
import { db } from "./db";
import { departmentOf } from "./department";
import { today } from "./shared";

/** What a new member takes over from a project, running or finished, or null when there is none. */
export async function projectToJoin(projectNameKey: string) {
  const [entries, plan] = await Promise.all([
    db.projectEntry.findMany({
      where: { projectNameKey, OR: [{ user: { archivedAt: null } }, { projectArchivedAt: { not: null } }] },
      orderBy: { createdAt: "asc" },
    }),
    db.project.findUnique({ where: { nameKey: projectNameKey } }),
  ]);
  const invited = plan?.invitedEmails ?? [];
  const finishedAt = entries.find((e) => e.projectArchivedAt)?.projectArchivedAt ?? null;
  const open = finishedAt ? [] : entries.filter((e) => !e.completedAt);
  // the people on it now; once it is over, everyone who was ever on it
  const team = open.length ? open : entries;
  if (!team.length && !plan) return null;
  // a project the PM created may have no members yet
  const start = team.length ? Math.min(...team.map((e) => e.startDate.getTime())) : plan!.startDate.getTime();
  const end = team.length ? Math.max(...team.map((e) => e.lastDate.getTime())) : plan!.lastDate.getTime();
  return {
    name: team[0]?.projectName ?? plan!.name,
    gitLink: team.find((e) => e.gitLink)?.gitLink ?? plan?.gitLink ?? "",
    start,
    end,
    invited,
    finishedAt,
    over: !!finishedAt || (!open.length && end < Date.parse(today())),
  };
}

/** Makes someone a member. The rest comes from the project; they can change it later with Edit. */
export async function addMember(userId: string, projectNameKey: string, role: ProjectRole, roleText: string | null, work: string | null) {
  const source = await projectToJoin(projectNameKey);
  if (!source) return false;
  // a finished project keeps its own dates and goes straight to their history
  const start = source.over ? source.start : Math.max(Date.parse(today()), source.start);
  await db.projectEntry.create({
    data: {
      userId,
      projectName: source.name,
      projectNameKey,
      projectRole: role,
      roleText,
      department: (await departmentOf(userId)) ?? "OTHER",
      startDate: new Date(start),
      lastDate: new Date(Math.max(start, source.end)),
      gitLink: source.gitLink,
      // their own work, kept on their entry; the project description stays as it is
      note: work,
      completedAt: source.over ? new Date() : null,
      projectArchivedAt: source.finishedAt,
    },
  });
  return true;
}
