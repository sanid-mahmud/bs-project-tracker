import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { ProjectRows } from "@/components/project-rows";
import { getProjects, type ProjectInfo } from "@/lib/projects";
import { today } from "@/lib/shared";

const DAY = 86_400_000;

/** How far a project is between its start and last date. */
function timeline(start: string, end: string) {
  const [from, to, now] = [start, end, today()].map((d) => Date.parse(d));
  const left = Math.round((to - now) / DAY);
  const percent = Math.min(100, Math.max(0, ((now - from) / Math.max(to - from, DAY)) * 100));
  const label = left < 0 ? "Past last date" : from > now ? "Not started yet" : left === 0 ? "Ends today" : `${left} day${left === 1 ? "" : "s"} left`;
  return { percent, label, urgent: left <= 7 };
}

export function ProjectHeading({ project: p }: { project: ProjectInfo }) {
  return (
    <div className="flex items-center gap-3">
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border font-semibold ${p.color}`}>{p.initials}</span>
      <div className="min-w-0 flex-1">
        <h2 className="truncate font-bold">{p.name}</h2>
        <p className="text-xs text-slate-500">Start {p.start} · End {p.end}</p>
      </div>
    </div>
  );
}

/** One card per active project, or (for the PM) one row each when there are many; a click opens the project's page. */
export async function ProjectCards({ userId, only, showMembers, compact }: { userId?: string; only?: string[]; showMembers?: boolean; compact?: boolean }) {
  const projects = await getProjects({ userId, only });
  if (!projects.length) return <p className="card text-sm text-slate-500">No projects yet.</p>;

  if (compact && projects.length > 6) {
    const rows = [...projects]
      .sort((a, b) => a.end.localeCompare(b.end))
      .map((p) => {
        const { label, urgent } = timeline(p.start, p.end);
        const members = showMembers ? p.members.map((m) => m.name).join(", ") : undefined;
        return { key: p.key, name: p.name, initials: p.initials, color: p.color, end: p.end, label, urgent, team: p.members.length, members };
      });
    return <ProjectRows rows={rows} />;
  }

  return (
    <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
      {projects.map((p) => {
        const time = timeline(p.start, p.end);
        return (
        <Link key={p.key} href={`/project?name=${encodeURIComponent(p.key)}`} className={`card block space-y-4 border-t-4 ${p.edge} transition duration-200 hover:-translate-y-1 hover:border-blue-300 hover:shadow-xl hover:shadow-blue-900/10`}>
          <ProjectHeading project={p} />
          <div className="space-y-1.5">
            <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div className={`h-full rounded-full ${time.urgent ? "bg-rose-300" : "bg-blue-300"}`} style={{ width: `${time.percent}%` }} />
            </div>
            <p className={`text-xs font-semibold ${time.urgent ? "text-rose-600" : "text-slate-500"}`}>{time.label}</p>
          </div>
          {showMembers && (
            <ul className="space-y-1 border-t border-slate-200 pt-3 text-sm">
              {p.members.map((m) => <li key={m.id}>{m.name} <span className="text-slate-500">· {m.detail}</span></li>)}
            </ul>
          )}
          <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
            <div className="flex shrink-0 -space-x-2">
              {p.members.slice(0, 2).map((m) => (
                <Avatar key={m.id} userId={m.userId} title={m.name} className="h-8 w-8 border-2 border-white" />
              ))}
              {p.members.length > 2 && <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-blue-100 text-xs font-bold text-blue-800">+{p.members.length - 2}</span>}
            </div>
            <p className="whitespace-nowrap text-sm font-semibold text-blue-700">Team ({p.members.length}) · View details →</p>
          </div>
        </Link>
        );
      })}
    </div>
  );
}
