import { MemberCard } from "@/components/member-card";
import { projectColors } from "@/lib/colors";
import { db } from "@/lib/db";
import { requirePm } from "@/lib/guard";
import { roleLabel } from "@/lib/shared";

export default async function PmMembersPage() {
  await requirePm();
  const users = await db.user.findMany({
    where: { role: "USER", archivedAt: null },
    // running ones first, then the finished ones, latest finished at the top
    include: { entries: { orderBy: [{ completedAt: { sort: "desc", nulls: "first" } }, { lastDate: "asc" }] } },
    orderBy: { fullName: "asc" },
  });

  const colorOf = await projectColors();
  return (
    <div className="space-y-4">
      <h1>Members ({users.length})</h1>
      {users.map((u) => (
        <MemberCard
          key={u.id}
          member={{
            id: u.id,
            name: u.fullName,
            bsId: u.bsId,
            email: u.email,
            projects: u.entries.map((e) => ({
              id: e.id,
              name: e.projectName,
              color: colorOf(e.projectNameKey).soft,
              // a project has a page while it runs, and once it is finished
              projectKey: e.projectArchivedAt || !e.completedAt ? e.projectNameKey : undefined,
              finished: Boolean(e.completedAt),
              role: roleLabel(e),
              note: e.note,
            })),
          }}
        />
      ))}
      {!users.length && <p className="card text-sm text-slate-500">No users yet.</p>}
    </div>
  );
}
