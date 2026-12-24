import { headers } from "next/headers";
import { inviteMember, removeInvite } from "@/app/actions/invites";
import { db } from "@/lib/db";
import { ActionForm, ConfirmButton } from "./forms";

/** PM only: who is invited to a project, and the mail to send them. */
export async function InviteBox({ projectKey, name }: { projectKey: string; name: string }) {
  const [project, users, team] = await Promise.all([
    db.project.findUnique({ where: { nameKey: projectKey } }),
    db.user.findMany({ where: { role: "USER", archivedAt: null }, select: { email: true, fullName: true }, orderBy: { email: "asc" } }),
    db.projectEntry.findMany({ where: { projectNameKey: projectKey }, select: { user: { select: { email: true } } } }),
  ]);
  const joined = new Set(team.map((e) => e.user.email));
  const signedUp = new Set(users.map((u) => u.email));
  const invited = project?.invitedEmails ?? [];
  const waiting = invited.filter((e) => !joined.has(e));

  // the mail is written here; the PM sends it from their own Gmail
  const origin = `${(await headers()).get("x-forwarded-proto") ?? "http"}://${(await headers()).get("host")}`;
  const mail = new URLSearchParams({
    view: "cm",
    fs: "1",
    to: waiting.join(","),
    su: `Invitation: ${name}`,
    body: `You are invited to the project "${name}".\n\nLog in (or sign up with this email) at ${origin}/login, then press Join on your Dashboard.`,
  });

  return (
    <section className="card space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2>Invites</h2>
        {waiting.length > 0 && (
          <a href={`https://mail.google.com/mail/?${mail}`} target="_blank" rel="noopener noreferrer" className="btn">Send by Gmail</a>
        )}
      </div>
      <ActionForm
        action={inviteMember}
        submit="Invite"
        hidden={{ key: projectKey }}
        fields={[{ name: "email", label: "Type a name or email", suggestions: users.filter((u) => !joined.has(u.email) && !invited.includes(u.email)).map((u) => ({ value: u.email, name: u.fullName })) }]}
      />
      <ul className="space-y-2 text-sm">
        {invited.map((e) => (
          <li key={e} className="flex flex-wrap items-center justify-between gap-2">
            <span>
              {e} <span className="text-slate-500">· {joined.has(e) ? "Joined" : signedUp.has(e) ? "Not joined yet" : "Not signed up yet"}</span>
            </span>
            {!joined.has(e) && <ConfirmButton action={removeInvite} id={`${projectKey}\n${e}`} label="Remove" question="Remove this invite?" />}
          </li>
        ))}
      </ul>
    </section>
  );
}
