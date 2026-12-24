import { joinProject } from "@/app/actions/projects";
import { db } from "@/lib/db";
import { today } from "@/lib/shared";
import { ActionForm } from "./forms";

/** Joining a running project: its name (suggested while typing) and the part the User works on. */
export async function JoinForm({ userId, name }: { userId: string; name?: string }) {
  const [entries, mine, planned] = await Promise.all([
    db.projectEntry.findMany({
      where: { user: { archivedAt: null }, completedAt: null, projectArchivedAt: null },
      distinct: ["projectNameKey"],
      select: { projectName: true, projectNameKey: true },
      orderBy: { projectNameKey: "asc" },
    }),
    db.projectEntry.findMany({ where: { userId }, select: { projectNameKey: true } }),
    db.project.findMany({ where: { lastDate: { gte: new Date(today()) } }, select: { nameKey: true, name: true } }),
  ]);
  const joined = new Set(mine.map((e) => e.projectNameKey));
  const running = new Map([...planned.map((p) => [p.nameKey, p.name] as const), ...entries.map((e) => [e.projectNameKey, e.projectName] as const)]);
  const names = [...running].filter(([key]) => !joined.has(key)).map(([, n]) => n);

  return (
    <ActionForm
      action={joinProject}
      submit="Join project"
      initial={name ? { projectName: name } : {}}
      fields={[
        { name: "projectName", label: "Project name (start typing)", suggestions: names, autoComplete: "off" },
        { name: "role", label: "Which part will you work on? (e.g. Backend, Frontend)", autoComplete: "off" },
        { name: "work", label: "Description: what work are you doing on this project? (optional)", type: "textarea" },
      ]}
    />
  );
}
