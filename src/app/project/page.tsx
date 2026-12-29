import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { BackLink } from "@/components/back-link";
import { notFound } from "next/navigation";
import { addLink, removeLink } from "@/app/actions/links";
import { deleteWholeProject, editProject, finishProject, removeMember, reopenProject } from "@/app/actions/pm";
import { ActionForm, ConfirmButton } from "@/components/forms";
import { InviteBox } from "@/components/invite-box";
import { ProjectHeading } from "@/components/project-cards";
import { db } from "@/lib/db";
import { requireLogin } from "@/lib/guard";
import { getProjects } from "@/lib/projects";
import { formatDateTime } from "@/lib/shared";

export default async function ProjectPage({ searchParams }: { searchParams: Promise<{ name?: string; edit?: string; link?: string }> }) {
  const user = await requireLogin();
  const { name, edit: wantsEdit, link: adding } = await searchParams;
  const pm = user.role === "PM";
  // a User can open only the projects they are on
  let [p] = name ? await getProjects({ only: [name], userId: pm ? undefined : user.id }) : [];
  // a finished project opens for the PM and for the people who were on it
  if (!p && name && (pm || (await db.projectEntry.findFirst({ where: { userId: user.id, projectNameKey: name, projectArchivedAt: { not: null } }, select: { id: true } }))))
    [p] = await getProjects({ only: [name], archived: true });
  if (!p) notFound();
  // members may edit a running project; a finished one is changed by the PM only
  const canEdit = pm || !p.archivedAt;
  const edit = canEdit ? wantsEdit : undefined;

  const href = `/project?name=${encodeURIComponent(p.key)}`;
  const link = "break-all text-blue-700 underline";

  const links = (
    <section className="card space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2>Links</h2>
        {!edit && (pm || !p.archivedAt) && <Link href={adding ? href : `${href}&link=1`} scroll={false} className="btn-light">{adding ? "Close" : "+ Add link"}</Link>}
      </div>
      {(edit || (adding && (pm || !p.archivedAt))) && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
          <ActionForm
            action={addLink}
            submit="Add link"
            hidden={{ key: p.key }}
            fields={[
              { name: "url", label: "Paste the link (https://…)", type: "url" },
              { name: "label", label: "Name (optional, e.g. Frontend, Backend, Live site)" },
            ]}
          />
        </div>
      )}
      {!p.links.length && <p className="text-sm text-slate-500">No links yet.</p>}
      <ul className="space-y-2 text-sm">
        {p.gitLinks.map((l) => (
          <li key={l}><span className="font-semibold">Git: </span><a href={l} target="_blank" rel="noopener noreferrer" className={link}>{l}</a></li>
        ))}
        {p.added.filter((l) => !p.gitLinks.includes(l.url)).map((l) => (
          <li key={l.id} className="flex flex-wrap items-center justify-between gap-2">
            <span className="min-w-0">
              {l.label && <span className="font-semibold">{l.label}: </span>}
              <a href={l.url} target="_blank" rel="noopener noreferrer" className={link}>{l.url}</a>
            </span>
            {(pm || !p.archivedAt) && <ConfirmButton action={removeLink} id={l.id} label="Remove" question="Remove this link?" />}
          </li>
        ))}
      </ul>
    </section>
  );

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <BackLink href={p.archivedAt ? (pm ? "/pm/finished" : "/history") : pm ? "/pm" : "/projects"}>Back to {p.archivedAt ? "Finished Projects" : "Dashboard"}</BackLink>
      <div className="card flex flex-wrap items-center justify-between gap-3">
        <ProjectHeading project={p} />
        {canEdit && (
          <div className="flex flex-wrap items-center gap-2">
            <Link href={edit ? href : `${href}&edit=1`} className="btn-light">{edit ? "Cancel" : "Edit"}</Link>
            {pm && !p.archivedAt && p.members.length > 0 && <ConfirmButton action={finishProject} id={p.key} label="Finish project" question="Finish it for everyone?" />}
          </div>
        )}
      </div>
      {p.archivedAt && (
        <section className="card space-y-3">
          <p className="text-sm text-slate-600">Finished on {formatDateTime(p.archivedAt)}.</p>
          {pm && (
            <>
              <h2>Reopen this project</h2>
              <ActionForm action={reopenProject} submit="Reopen" hidden={{ key: p.key }} fields={[{ name: "lastDate", label: "New last date", type: "date" }]} />
            </>
          )}
        </section>
      )}
      {edit && (
        <section className="card space-y-3">
          <h2>Edit project</h2>
          <ActionForm
            action={editProject}
            submit="Save"
            hidden={{ key: p.key }}
            initial={{ projectName: p.name, description: p.description, startDate: p.start, lastDate: p.end }}
            fields={[
              { name: "projectName", label: "Project name" },
              { name: "description", label: "Description", type: "textarea" },
              ...(!p.archivedAt
                ? [
                    { name: "startDate", label: "Start date", type: "date" },
                    { name: "lastDate", label: "Project last date", type: "date" },
                  ]
                : []),
            ]}
          />
        </section>
      )}
      {edit && links}
      <section className="card">
        <h2>Description</h2>
        <p className="mt-2 text-sm whitespace-pre-wrap">{p.description || <span className="text-slate-500">No description yet.</span>}</p>
      </section>
      {!edit && links}
      {p.archivedAt ? (
        <section className="space-y-2">
          <h2>History ({p.members.length})</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>{["Name", "Role", "Department", "Start date", "Last date", ...(pm ? ["Note", "Action"] : [])].map((h) => <th key={h}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {p.members.map((m) => (
                  <tr key={m.id}>
                    <td className="font-semibold text-slate-900"><span className="flex items-center gap-2"><Avatar userId={m.userId} className="h-7 w-7" />{pm ? <Link href={`/pm/person/${m.userId}`} className="hover:text-blue-700">{m.name}</Link> : m.name}</span></td>
                    <td>{m.role}</td>
                    <td>{m.department}</td>
                    <td className="whitespace-nowrap">{m.start}</td>
                    <td className="whitespace-nowrap">{m.last}</td>
                    {pm && <td>{m.note}</td>}
                    {pm && <td><div className="flex justify-center"><ConfirmButton action={removeMember} id={m.id} label="Remove" question={`Remove ${m.name}?`} /></div></td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <section className="card">
          <h2>Members ({p.members.length})</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {p.members.map((m) => (
              <li key={m.id} className="flex items-start gap-3 py-1">
                <Avatar userId={m.userId} />
                <div className="min-w-0 flex-1">
                {pm ? <Link href={`/pm/person/${m.userId}`} className={link}>{m.name}</Link> : m.name} <span className="text-slate-500">· {m.detail}</span>
                {pm && m.note && <p className="whitespace-pre-wrap text-slate-600">{m.note}</p>}
                </div>
                {pm && <ConfirmButton action={removeMember} id={m.id} label="Remove" question={`Remove ${m.name} from this project?`} />}
              </li>
            ))}
          </ul>
        </section>
      )}
      {pm && !p.archivedAt && <InviteBox projectKey={p.key} name={p.name} />}
      {edit && (
        <section className="card flex flex-wrap items-center justify-between gap-3 border-red-200">
          <div>
            <h2>Delete project</h2>
            <p className="text-sm text-slate-600">For a project made by mistake. It is removed for everyone.</p>
          </div>
          <ConfirmButton action={deleteWholeProject} id={p.key} label="Delete project" question="Delete it for everyone? This cannot be undone." />
        </section>
      )}
    </div>
  );
}
