import { FilterBar } from "@/components/filter-bar";
import { ProjectTag } from "@/components/project-tag";
import { requirePm } from "@/lib/guard";
import type { Filters } from "@/lib/pm";
import { getProjects } from "@/lib/projects";
import { isoDate } from "@/lib/shared";

export default async function FinishedProjectsPage({ searchParams }: { searchParams: Promise<Filters> }) {
  await requirePm();
  const params = await searchParams;
  const q = params.q?.trim().toLowerCase();
  const projects = (await getProjects({ archived: true }))
    .filter((p) => !q || p.name.toLowerCase().includes(q))
    // a project that ran out of time finished on its last date; one the PM finished early, on that day
    .map((p) => {
      const marked = p.archivedAt ? isoDate(p.archivedAt) : p.end;
      return { ...p, finished: marked < p.end ? marked : p.end };
    })
    .sort((a, b) => b.finished.localeCompare(a.finished));

  return (
    <div className="space-y-4">
      <h1>Finished Projects</h1>
      <FilterBar base="/pm/finished" params={params} roles={[]} projects={[]} placeholder="Search project name" />
      <div className="table-wrap">
        <table>
          <thead>
            <tr>{["Project name", "Start date", "Finished date", "GitHub link"].map((h) => <th key={h}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {projects.map((p) => (
              <tr key={p.key}>
                <td><ProjectTag name={p.name} color={p.color} projectKey={p.key} /></td>
                <td className="whitespace-nowrap">{p.start}</td>
                <td className="whitespace-nowrap">{p.finished}</td>
                <td>
                  {p.links.map((l) => (
                    <a key={l} href={l} target="_blank" rel="noopener noreferrer" className="block break-all text-blue-700 hover:underline">{l.replace("https://", "")}</a>
                  ))}
                </td>
              </tr>
            ))}
            {!projects.length && <tr><td colSpan={4} className="text-slate-500">No finished projects.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
