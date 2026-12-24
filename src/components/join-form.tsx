import { joinProject } from "@/app/actions/projects";
import { db } from "@/lib/db";
import { projectNames } from "@/lib/names";
import { ROLE_LABELS } from "@/lib/shared";
import { ActionForm } from "./forms";

/** Joining a project, running or finished: its name (suggested while typing) and the part the User worked on. */
export async function JoinForm({ userId, name }: { userId: string; name?: string }) {
  const [known, mine] = await Promise.all([
    projectNames(userId),
    db.projectEntry.findMany({ where: { userId }, select: { projectNameKey: true } }),
  ]);
  const joined = new Set(mine.map((e) => e.projectNameKey));
  const names = known.filter((p) => !joined.has(p.key)).map((p) => p.name);

  return (
    <ActionForm
      action={joinProject}
      submit="Join project"
      initial={name ? { projectName: name } : {}}
      fields={[
        { name: "projectName", label: "Project name (start typing)", suggestions: names, autoComplete: "off" },
        { name: "projectRole", label: "Which part will you work on?", options: Object.entries(ROLE_LABELS), other: "roleText" },
        { name: "work", label: "Description: what work are you doing on this project? (optional)", type: "textarea" },
      ]}
    />
  );
}
