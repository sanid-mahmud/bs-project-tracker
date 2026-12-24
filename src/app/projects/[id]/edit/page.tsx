import { notFound } from "next/navigation";
import { ProjectForm } from "@/components/project-form";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/guard";
import { endedByDate, isoDate } from "@/lib/shared";

export default async function EditProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const e = await db.projectEntry.findFirst({ where: { id, userId: user.id } });
  if (!e) notFound();
  return (
    <div className="card mx-auto max-w-lg space-y-4">
      <h1>Edit project</h1>
      {endedByDate(e) && <p className="text-sm text-slate-600">This project is finished because its last date passed. Set today or a later date to make it active again.</p>}
      <ProjectForm
        id={e.id}
        initial={{
          projectName: e.projectName, projectRole: e.projectRole, roleText: e.roleText ?? "", startDate: isoDate(e.startDate),
          lastDate: isoDate(e.lastDate), gitLink: e.gitLink, note: e.note ?? "", description: e.description ?? "",
        }}
      />
    </div>
  );
}
