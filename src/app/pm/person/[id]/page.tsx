import { Avatar } from "@/components/avatar";
import { changeDepartment, reactivateEntry } from "../../../actions/pm";
import { ActionForm } from "@/components/forms";
import { departmentOf } from "@/lib/department";
import { BackLink } from "@/components/back-link";
import { notFound } from "next/navigation";
import { ProjectTag } from "@/components/project-tag";
import { Stats } from "@/components/ui";
import { RoleBox, WorkBox } from "@/components/work";
import { projectColors } from "@/lib/colors";
import { db } from "@/lib/db";
import { requirePm } from "@/lib/guard";
import { DEPARTMENT_LABELS, isoDate, roleLabel, today } from "@/lib/shared";

const STATUS_COLORS = {
  "Onboard now": "border-emerald-200 bg-emerald-50 text-emerald-800",
  Upcoming: "border-blue-200 bg-blue-50 text-blue-800",
  Completed: "border-slate-300 bg-slate-100 text-slate-700",
  // was still on it when the account was archived
  Left: "border-amber-200 bg-amber-50 text-amber-800",
};

export default async function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePm();
  const { id } = await params;
  const person = await db.user.findFirst({ where: { id, role: "USER" }, include: { entries: { orderBy: { startDate: "desc" } } } });
  if (!person) notFound();

  const colorOf = await projectColors();
  const department = await departmentOf(person.id);
  const history = person.entries.map((e) => ({
    ...e,
    status: e.completedAt ? ("Completed" as const) : person.archivedAt ? ("Left" as const) : isoDate(e.startDate) > today() ? ("Upcoming" as const) : ("Onboard now" as const),
  }));
  const count = (status: keyof typeof STATUS_COLORS) => history.filter((e) => e.status === status).length;
  // how many projects they had each role on
  const roles = new Map<string, number>();
  for (const e of history) roles.set(roleLabel(e), (roles.get(roleLabel(e)) ?? 0) + 1);

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <BackLink href={person.archivedAt ? "/pm/archived" : "/pm/users"}>Back to {person.archivedAt ? "Archived Accounts" : "All Users"}</BackLink>
      <div className="card space-y-3">
        <div className="flex items-center gap-4">
          <Avatar userId={person.id} className="h-16 w-16 border border-slate-200" />
          <div>
          <h1>{person.fullName}</h1>
          <p className="mt-1 text-sm text-slate-500">BS ID: {person.bsId} · {person.email}{person.archivedAt ? " · Archived" : ""}</p>
          </div>
        </div>
        <div className="max-w-xs border-t border-slate-100 pt-3">
          <ActionForm
            action={changeDepartment}
            submit="Save department"
            hidden={{ userId: person.id }}
            initial={{ department: department ?? "" }}
            fields={[{ name: "department", label: "Department", options: Object.entries(DEPARTMENT_LABELS) }]}
          />
        </div>
        {roles.size > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="font-semibold text-slate-700">Roles:</span>
            {[...roles].map(([role, n]) => <RoleBox key={role} role={`${role} × ${n}`} />)}
          </div>
        )}
      </div>
      <Stats items={[["Total projects", history.length], ["Onboard now", count("Onboard now")], ["Completed", count("Completed")]]} />
      <h2>Total history ({history.length})</h2>
      {history.length ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>{["Project name", "Status", "Role", "Work description", "Department", "Start date", "Last date", "Git link", "Actions"].map((h) => <th key={h}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {history.map((e) => (
                <tr key={e.id}>
                  {/* a project has a page while it runs, and once it is finished */}
                  <td><ProjectTag name={e.projectName} color={colorOf(e.projectNameKey).soft} projectKey={e.projectArchivedAt || (!e.completedAt && !person.archivedAt) ? e.projectNameKey : undefined} /></td>
                  <td><span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-bold whitespace-nowrap ${STATUS_COLORS[e.status]}`}>{e.status}</span></td>
                  <td><RoleBox role={roleLabel(e)} /></td>
                  <td><WorkBox text={e.note} /></td>
                  <td>{DEPARTMENT_LABELS[e.department]}</td>
                  <td className="whitespace-nowrap">{isoDate(e.startDate)}</td>
                  <td className="whitespace-nowrap">{isoDate(e.lastDate)}</td>
                  <td>{e.gitLink ? <a href={e.gitLink} target="_blank" rel="noopener noreferrer" title={e.gitLink} className="mx-auto block w-40 truncate text-blue-700 hover:underline">{e.gitLink.replace("https://", "")}</a> : "—"}</td>
                  <td>
                    {e.completedAt && !e.projectArchivedAt && !person.archivedAt ? (
                      <form action={reactivateEntry}><input type="hidden" name="id" value={e.id} /><button className="btn-light whitespace-nowrap">Make active</button></form>
                    ) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="card text-sm text-slate-500">No projects yet.</p>
      )}
    </div>
  );
}
