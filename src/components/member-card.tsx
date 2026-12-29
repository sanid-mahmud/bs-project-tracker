import Link from "next/link";
import { archiveUser } from "@/app/actions/pm";
import { Avatar } from "./avatar";
import { ConfirmButton } from "./forms";
import { ProjectTag } from "./project-tag";
import { RoleBox } from "./work";

export type MemberProject = { id: string; name: string; color: string; projectKey?: string; finished: boolean; role: string; note: string | null };
export type Member = { id: string; name: string; bsId: string; email: string; projects: MemberProject[] };

const count = "rounded-full border px-2.5 py-0.5 text-xs font-bold whitespace-nowrap";
const green = "border-emerald-200 bg-emerald-50 text-emerald-800";
const grey = "border-slate-300 bg-slate-100 text-slate-700";

/** One person and all their projects, in a box of its own. */
export function MemberCard({ member: m }: { member: Member }) {
  const running = m.projects.filter((p) => !p.finished).length;
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-sm shadow-slate-900/5">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-slate-200 bg-slate-50 px-5 py-4">
        <Avatar userId={m.id} className="h-12 w-12" />
        <div className="min-w-0">
          <h2><Link href={`/pm/person/${m.id}`} className="hover:text-blue-700">{m.name}</Link></h2>
          <p className="text-sm break-words text-slate-500">{m.bsId} · {m.email}</p>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <span className={`${count} ${green}`}>{running} running</span>
          <span className={`${count} ${grey}`}>{m.projects.length - running} finished</span>
          <ConfirmButton action={archiveUser} id={m.id} label="Archive" question={`Archive ${m.name}?`} />
        </div>
      </header>
      {m.projects.length ? (
        <div className="overflow-x-auto">
          {/* fixed widths, so the columns line up from one box to the next */}
          <table className="w-full min-w-[44rem] table-fixed text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs tracking-wider text-slate-500 uppercase">
                <th className="w-[28%] px-5 py-2.5 font-bold">Project</th>
                <th className="w-[12%] px-3 py-2.5 font-bold">Status</th>
                <th className="w-[20%] px-3 py-2.5 font-bold">Role</th>
                <th className="px-3 py-2.5 pr-5 font-bold">Work description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {m.projects.map((p) => (
                <tr key={p.id} className="align-top hover:bg-blue-50/40">
                  <td className="px-5 py-3 [&>*]:max-w-full [&>*]:whitespace-normal"><ProjectTag name={p.name} color={p.color} projectKey={p.projectKey} /></td>
                  <td className="px-3 py-3"><span className={`inline-block ${count} ${p.finished ? grey : green}`}>{p.finished ? "Finished" : "Running"}</span></td>
                  <td className="px-3 py-3 [&>*]:max-w-full [&>*]:text-[13px] [&>*]:whitespace-normal"><RoleBox role={p.role} /></td>
                  <td className="px-3 py-3 pr-5 break-words whitespace-pre-wrap text-slate-600">{p.note || <span className="text-slate-400">Not written yet</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="px-5 py-4 text-sm text-slate-500">No projects yet.</p>
      )}
    </section>
  );
}
