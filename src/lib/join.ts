import type { ProjectRole } from "../generated/prisma/enums";
import { db } from "./db";
import { departmentOf } from "./department";
import { today } from "./shared";

/** What a new member takes over from a running project, or null when it is not running. */
export async function runningProject(projectNameKey: string) {
  const [team, plan, finished] = await Promise.all([
    db.projectEntry.findMany({ where: { projectNameKey, completedAt: null, projectArchivedAt: null, user: { archivedAt: null } }, orderBy: { createdAt: "asc" } }),
    db.project.findUnique({ where: { nameKey: projectNameKey } }),
    db.projectEntry.findFirst({ where: { projectNameKey, projectArchivedAt: { not: null } }, select: { id: true } }),
  ]);
  const invited = plan?.invitedEmails ?? [];
  if (team.length)
    return {
      name: team[0].projectName,
      gitLink: team.find((e) => e.gitLink)?.gitLink ?? "",
      start: Math.min(...team.map((e) => e.startDate.getTime())),
      end: Math.max(...team.map((e) => e.lastDate.getTime())),
      invited,
    };
  // a project the PM created may have no members yet
  if (finished || !plan || plan.lastDate.getTime() < Date.parse(today())) return null;
  return { name: plan.name, gitLink: plan.gitLink, start: plan.startDate.getTime(), end: plan.lastDate.getTime(), invited };
}

/** Makes someone a member. The rest comes from the project; they can change it later with Edit. */
export async function addMember(userId: string, projectNameKey: string, role: ProjectRole, roleText: string | null, work: string | null) {
  const source = await runningProject(projectNameKey);
  if (!source) return false;
  const start = Math.max(Date.parse(today()), source.start);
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
    },
  });
  return true;
}
