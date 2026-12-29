import Link from "next/link";
import { Avatar } from "./avatar";
import { projectColors } from "@/lib/colors";
import { db } from "@/lib/db";
import { COLUMNS, pmRows, type Filters } from "@/lib/pm";
import { dueState, ROLE_LABELS } from "@/lib/shared";
import { FilterBar } from "./filter-bar";
import { ProjectTag } from "./project-tag";

/** Search and filters. They are kept in the URL. */
export async function PmFilters({ params, base }: { params: Filters; base: string }) {
  const projects = await db.projectEntry.findMany({
    where: { user: { archivedAt: null } },
    distinct: ["projectNameKey"],
    select: { projectName: true, projectNameKey: true },
    orderBy: { projectNameKey: "asc" },
  });
  return (
    <FilterBar
      base={base}
      params={params}
      roles={Object.entries(ROLE_LABELS)}
      projects={projects.map((p): [string, string] => [p.projectNameKey, p.projectName])}
    />
  );
}

export async function PmTable({ params, history }: { params: Filters; history: boolean }) {
  const [rows, colorOf] = await Promise.all([pmRows(params, history), projectColors()]);
  const query = (changes: Record<string, string>) => `?${new URLSearchParams({ ...params, ...changes } as Record<string, string>)}`;
  const sort = params.sort ?? "last";
  const dir = params.dir === "desc" ? "desc" : "asc";
  // each person's work description is read on the Members page, not in this table
  const columns = COLUMNS.filter(([key]) => key !== "note");

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {columns.map(([key, label]) => (
              <th key={key}>
                <Link href={query({ sort: key, dir: sort === key && dir === "asc" ? "desc" : "asc" })}>
                  {label}{sort === key ? (dir === "asc" ? " ▲" : " ▼") : ""}
                </Link>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            // the name and BS ID are written once and span all of that person's rows
            const first = rows[i - 1]?.userId !== r.userId;
            const span = rows.filter((x) => x.userId === r.userId).length;
            const state = history ? "ok" : dueState(r.lastDate);
            return (
              <tr key={r.id} data-due={state} className={`${state === "passed" ? "bg-red-50" : ""} ${first && i ? "[&>td]:border-t-slate-400" : ""}`}>
                {first && (
                  <>
                    <td rowSpan={span} className="bg-white align-middle whitespace-nowrap"><Link href={`/pm/person/${r.userId}`} className="flex flex-col items-center gap-1.5 font-semibold text-slate-900 hover:text-blue-700"><Avatar userId={r.userId} className="h-10 w-10" />{r.name}</Link></td>
                    <td rowSpan={span} className="bg-white align-middle whitespace-nowrap">{r.bsId}</td>
                  </>
                )}
                {columns.filter(([key]) => key !== "name" && key !== "bsId").map(([key]) => (
                  <td key={key} className="whitespace-nowrap">
                    {key === "project" ? <ProjectTag name={r.project} color={colorOf(r.projectKey).soft} projectKey={history && !r.projectArchived ? undefined : r.projectKey} /> : key === "git" ? !r.git ? "—" : <a href={r.git} target="_blank" rel="noopener noreferrer" title={r.git} className="mx-auto block max-w-56 truncate text-blue-700 hover:underline">{r.git.replace("https://", "")}</a> : r[key]}
                  </td>
                ))}
              </tr>
            );
          })}
          {!rows.length && <tr><td colSpan={columns.length} className="text-slate-500">No entries.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
