import { BackLink } from "@/components/back-link";
import { createProject } from "@/app/actions/invites";
import { ActionForm } from "@/components/forms";
import { db } from "@/lib/db";
import { requirePm } from "@/lib/guard";
import { projectNames } from "@/lib/names";

export default async function PmNewProjectPage() {
  await requirePm();
  const users = await db.user.findMany({ where: { role: "USER", archivedAt: null }, select: { email: true, fullName: true }, orderBy: { fullName: "asc" } });
  const names = await projectNames();
  return (
    <div className="mx-auto max-w-lg space-y-4">
      <BackLink href="/pm">Back to Dashboard</BackLink>
      <div className="card space-y-4">
        <h1>Create project</h1>
        <ActionForm
          action={createProject}
          submit="Create project"
          fields={[
            { name: "projectName", label: "Project name", taken: { names, pm: true } },
            { name: "description", label: "Project description", type: "textarea" },
            { name: "startDate", label: "Start date", type: "date" },
            { name: "lastDate", label: "Project last date", type: "date" },
            { name: "gitLink", label: "Git link (optional, you can add it later)", type: "url" },
            { name: "invites", label: "Invite (optional): type a name or email", multiple: true, suggestions: users.map((u) => ({ value: u.email, name: u.fullName })) },
          ]}
        />
      </div>
    </div>
  );
}
