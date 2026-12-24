import { archiveUser } from "../../actions/pm";
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { ConfirmButton } from "@/components/forms";
import { ProjectTag } from "@/components/project-tag";
import { projectColors } from "@/lib/colors";
import { RoleBox, WorkBox } from "@/components/work";
import { db } from "@/lib/db";
import { requirePm } from "@/lib/guard";
import { roleLabel } from "@/lib/shared";

export default async function PmMembersPage() {
  await requirePm();
  const users = await db.user.findMany({
    where: { role: "USER", archivedAt: null },
    include: { entries: { where: { completedAt: null }, orderBy: { lastDate: "asc" } } },
    orderBy: { fullName: "asc" },
  });

  const colorOf = await projectColors();
  return (
    <div className="space-y-4">
      <h1>Members ({users.length})</h1>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>{["Name", "BS ID", "BS email", "Active project", "Role", "Work description", "Actions"].map((h) => <th key={h}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {users.map((u) =>
              // one row per project; the person's own cells span their rows
              (u.entries.length ? u.entries : [null]).map((e, i) => (
                <tr key={e?.id ?? u.id}>
                  {i === 0 && (
                    <>
                      <td rowSpan={u.entries.length || 1}><Link href={`/pm/person/${u.id}`} className="flex flex-col items-center gap-1.5 font-semibold text-slate-900 hover:text-blue-700"><Avatar userId={u.id} className="h-10 w-10" />{u.fullName}</Link></td>
                      <td rowSpan={u.entries.length || 1}>{u.bsId}</td>
                      <td rowSpan={u.entries.length || 1}>{u.email}</td>
                    </>
                  )}
                  {e ? (
                    <>
                      <td><ProjectTag name={e.projectName} color={colorOf(e.projectNameKey).soft} projectKey={e.projectNameKey} /></td>
                      <td><RoleBox role={roleLabel(e)} /></td>
                      <td><WorkBox text={e.note} /></td>
                    </>
                  ) : (
                    <td colSpan={3} className="text-slate-500">No active project</td>
                  )}
                  {i === 0 && <td rowSpan={u.entries.length || 1}><ConfirmButton action={archiveUser} id={u.id} label="Archive" question={`Archive ${u.fullName}?`} /></td>}
                </tr>
              )),
            )}
            {!users.length && <tr><td colSpan={7} className="text-slate-500">No users yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
