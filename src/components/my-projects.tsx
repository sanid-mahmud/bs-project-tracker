import Link from "next/link";
import { completeProject, deleteProject } from "@/app/actions/projects";
import { db } from "@/lib/db";
import { DEPARTMENT_LABELS, formatDateTime, isoDate, roleLabel } from "@/lib/shared";
import { ConfirmButton } from "./forms";
import { RoleBox, WorkBox } from "./work";

export async function MyProjects({ userId, history }: { userId: string; history: boolean }) {
  const entries = await db.projectEntry.findMany({
    where: { userId, completedAt: history ? { not: null } : null },
    orderBy: history ? { completedAt: "desc" } : { lastDate: "asc" },
  });
  if (!entries.length)
    return <p className="card text-sm text-slate-500">{history ? "No finished projects yet." : "No projects yet. Add your first one."}</p>;

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>{["Project name", "Role", "Work description", "Department", "Start date", "Last date", "Git link", "Last updated", "Actions"].map((h) => <th key={h}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {entries.map((e) => (
            <tr key={e.id}>
              <td>
                {e.projectArchivedAt ? (
                  <Link href={`/project?name=${encodeURIComponent(e.projectNameKey)}`} className="font-semibold text-blue-700 hover:underline">{e.projectName}</Link>
                ) : (
                  e.projectName
                )}
              </td>
              <td><RoleBox role={roleLabel(e)} /></td>
              <td><WorkBox text={e.note} /></td>
              <td>{DEPARTMENT_LABELS[e.department]}</td>
              <td className="whitespace-nowrap">{isoDate(e.startDate)}</td>
              <td className="whitespace-nowrap">{isoDate(e.lastDate)}</td>
              <td>{e.gitLink ? <a href={e.gitLink} target="_blank" rel="noopener noreferrer" title={e.gitLink} className="mx-auto block w-48 truncate text-blue-700 hover:underline">{e.gitLink.replace("https://", "")}</a> : "—"}</td>
              <td className="whitespace-nowrap">{formatDateTime(e.updatedAt)}</td>
              <td>
                <div className="flex justify-center gap-2">
                  {e.projectArchivedAt ? (
                    <span className="text-slate-500">Project finished</span>
                  ) : history ? null : (
                    <>
                      <Link href={`/projects/${e.id}/edit`} className="btn-light">Edit</Link>
                      <ConfirmButton action={completeProject} id={e.id} label="Completed" question="Only the PM can undo this. Sure?" />
                    </>
                  )}
                  {!e.projectArchivedAt && <ConfirmButton action={deleteProject} id={e.id} label="Delete" question="Delete?" />}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
