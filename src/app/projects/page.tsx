import Link from "next/link";
import { ProjectCards } from "@/components/project-cards";
import { db } from "@/lib/db";
import { Stats } from "@/components/ui";
import { requireUser } from "@/lib/guard";
import { dueState, today } from "@/lib/shared";

export default async function ProjectsPage() {
  const user = await requireUser();
  const entries = await db.projectEntry.findMany({ where: { userId: user.id }, select: { completedAt: true, lastDate: true } });
  const active = entries.filter((e) => !e.completedAt);
  const [asked, mine] = await Promise.all([
    db.project.findMany({ where: { invitedEmails: { has: user.email }, lastDate: { gte: new Date(today()) } }, orderBy: { createdAt: "desc" } }),
    db.projectEntry.findMany({ where: { OR: [{ userId: user.id }, { projectArchivedAt: { not: null } }] }, select: { projectNameKey: true } }),
  ]);
  const waiting = await db.joinRequest.findMany({ where: { userId: user.id, status: "PENDING" }, orderBy: { updatedAt: "desc" } });
  const invites = asked.filter((p) => !mine.some((e) => e.projectNameKey === p.nameKey));
  const stats = [
    ["Active projects", active.length],
    ["Past last date", active.filter((e) => dueState(e.lastDate) === "passed").length],
    ["Completed", entries.length - active.length],
  ];
  return (
    <div className="space-y-6">
      <h1>Dashboard</h1>
      <Stats items={stats} />
      {waiting.length > 0 && (
        <p className="card text-sm">Waiting for the PM to accept: <b>{waiting.map((r) => r.projectName).join(", ")}</b></p>
      )}
      {invites.length > 0 && (
        <section className="space-y-2">
          <h2>Invitations ({invites.length})</h2>
          {invites.map((p) => (
            <div key={p.nameKey} className="card flex flex-wrap items-center justify-between gap-3 border-l-4 border-l-blue-400">
              <div className="min-w-0">
                <p className="font-bold">{p.name}</p>
                {p.description && <p className="text-sm whitespace-pre-wrap text-slate-600">{p.description}</p>}
              </div>
              <Link href={`/projects/new?join=1&name=${encodeURIComponent(p.name)}`} className="btn">Join</Link>
            </div>
          ))}
        </section>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2>Projects</h2>
        <div className="flex flex-wrap gap-2">
          <Link href="/projects/new?join=1" className="btn-light">Add in a project</Link>
          <Link href="/projects/new" className="btn">+ Create new project</Link>
        </div>
      </div>
      <ProjectCards userId={user.id} />
    </div>
  );
}
