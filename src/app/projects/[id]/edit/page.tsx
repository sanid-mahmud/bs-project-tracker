import { notFound } from "next/navigation";
import { ProjectForm } from "@/components/project-form";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/guard";
import { isoDate } from "@/lib/shared";

export default async function EditProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const e = await db.projectEntry.findFirst({ where: { id, userId: user.id, completedAt: null } });
  if (!e) notFound();
  return (
    <div className="card mx-auto max-w-lg space-y-4">
      <h1>Edit project</h1>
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
