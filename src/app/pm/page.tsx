import { ProjectCards } from "@/components/project-cards";
import { PmFilters } from "@/components/pm-projects";
import { db } from "@/lib/db";
import { Stats } from "@/components/ui";
import { requirePm } from "@/lib/guard";
import { pmRows, type Filters } from "@/lib/pm";
import { getProjects } from "@/lib/projects";
import Link from "next/link";

export default async function PmDashboard({ searchParams }: { searchParams: Promise<Filters> }) {
  await requirePm();
  const params = await searchParams;
  const searching = Boolean(params.q?.trim() || params.role || params.project);
  // projects that have someone matching the search; their cards still list the whole team
  const found = searching ? [...new Set((await pmRows(params, false)).map((r) => r.projectKey))] : undefined;
  const [active, people, finished] = await Promise.all([
    getProjects(),
    db.user.count({ where: { role: "USER", archivedAt: null } }),
    db.projectEntry.findMany({ where: { projectArchivedAt: { not: null } }, distinct: ["projectNameKey"], select: { id: true, projectNameKey: true } }),
  ]);
  const stats = [
    ["Total people", people],
    ["Total projects", active.length],
    ["Finished projects", finished.length],
  ];

  return (
    <div className="space-y-6">
      <h1>Dashboard</h1>
      <PmFilters params={params} base="/pm" />
      <Stats items={stats} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2>{found ? `Projects found (${found.length})` : "Projects"}</h2>
        <div className="flex flex-wrap gap-2">
          <a href={`/pm/export?${new URLSearchParams(params as Record<string, string>)}`} className="btn-light">Download Excel</a>
          <Link href="/pm/projects/new" className="btn">+ Create project</Link>
        </div>
      </div>
      <ProjectCards only={found} showMembers={searching} compact />
    </div>
  );
}
