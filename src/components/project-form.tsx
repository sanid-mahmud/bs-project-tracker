import { saveProject } from "@/app/actions/projects";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/guard";
import { projectNames } from "@/lib/names";
import { nameKey, ROLE_LABELS } from "@/lib/shared";
import { ActionForm } from "./forms";

/** mode "create" starts a new project; editing an entry passes no mode. */
export async function ProjectForm({ initial, id, mode }: { initial?: Record<string, string>; id?: string; mode?: "create" }) {
  // Only project names are shared here, never who is on them.
  const names = await db.projectEntry.findMany({
    where: { user: { archivedAt: null }, projectArchivedAt: null },
    distinct: ["projectNameKey"],
    select: { projectName: true },
    orderBy: { projectNameKey: "asc" },
  });
  const taken = mode ? { names: await projectNames((await requireUser()).id) } : undefined;
  const added = id && initial?.projectName
    ? await db.projectLink.findMany({ where: { projectNameKey: nameKey(initial.projectName) }, orderBy: { createdAt: "asc" }, select: { url: true } })
    : [];
  return (
    <ActionForm
      action={saveProject}
      submit="Submit"
      initial={initial}
      hidden={id ? { id } : mode ? { mode } : {}}
      fields={[
        { name: "projectName", label: "Project name", suggestions: mode ? undefined : names.map((n) => n.projectName), taken, autoComplete: "off" },
        { name: "description", label: "Project description (optional)", type: "textarea" },
        { name: "projectRole", label: "My role in the project", options: Object.entries(ROLE_LABELS), other: "roleText" },
        { name: "startDate", label: "Start date", type: "date" },
        { name: "lastDate", label: "Project last date", type: "date" },
        { name: "gitLink", label: "Git link (optional, you can add it later)", type: "url" },
        { name: "links", label: "More links (optional)", type: "links", existing: added.map((l) => l.url) },
        { name: "note", label: "Work description: which parts are you working on? (optional)", type: "textarea" },
      ]}
    />
  );
}
