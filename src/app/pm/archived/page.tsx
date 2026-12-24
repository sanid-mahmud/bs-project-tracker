import Link from "next/link";
import { restoreUser } from "../../actions/pm";
import { Avatar } from "@/components/avatar";
import { db } from "@/lib/db";
import { requirePm } from "@/lib/guard";
import { formatDateTime } from "@/lib/shared";

export default async function ArchivedAccountsPage() {
  await requirePm();
  const gone = await db.user.findMany({
    where: { role: "USER", archivedAt: { not: null } },
    include: { _count: { select: { entries: true } } },
    orderBy: { archivedAt: "desc" },
  });

  return (
    <div className="space-y-4">
      <h1>Archived Accounts ({gone.length})</h1>
      <p className="text-sm text-slate-500">Click a name to see every project that person worked on.</p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>{["Name", "BS ID", "BS email", "Projects", "Archived on", "Actions"].map((h) => <th key={h}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {gone.map((u) => (
              <tr key={u.id}>
                <td>
                  <Link href={`/pm/person/${u.id}`} className="flex flex-col items-center gap-1.5 font-semibold text-slate-900 hover:text-blue-700">
                    <Avatar userId={u.id} className="h-10 w-10" />{u.fullName}
                  </Link>
                </td>
                <td>{u.bsId}</td>
                <td>{u.email}</td>
                <td>{u._count.entries}</td>
                <td className="whitespace-nowrap">{formatDateTime(u.archivedAt!)}</td>
                <td>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <Link href={`/pm/person/${u.id}`} className="btn-light whitespace-nowrap">View history</Link>
                    <form action={restoreUser}><input type="hidden" name="id" value={u.id} /><button className="btn-light">Restore</button></form>
                  </div>
                </td>
              </tr>
            ))}
            {!gone.length && <tr><td colSpan={6} className="text-slate-500">No archived accounts.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
