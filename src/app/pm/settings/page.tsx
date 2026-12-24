import { addPm, resetPassword } from "@/app/actions/pm";
import { ActionForm } from "@/components/forms";
import { PasswordCard } from "@/components/password-card";
import { PhotoCard } from "@/components/photo-card";
import { db } from "@/lib/db";
import { requirePm } from "@/lib/guard";

export default async function PmSettingsPage() {
  const pm = await requirePm();
  const users = await db.user.findMany({ where: { role: "USER", archivedAt: null }, select: { email: true, fullName: true }, orderBy: { fullName: "asc" } });
  const pms = await db.user.findMany({ where: { role: "PM" }, select: { id: true, fullName: true, email: true }, orderBy: { createdAt: "asc" } });
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1>Settings</h1>
      <section className="card space-y-3">
        <h2>Project Managers ({pms.length})</h2>
        <ul className="space-y-1 text-sm">
          {pms.map((m) => <li key={m.id}><b>{m.fullName}</b> <span className="text-slate-500">· {m.email}{m.id === pm.id && " · you"}</span></li>)}
        </ul>
        <details>
          <summary className="btn inline-block cursor-pointer list-none">+ Add new PM</summary>
          <div className="mt-4 space-y-3">
            <p className="text-sm text-slate-600">A PM sees and can do everything you can, including adding more PMs.</p>
            <ActionForm
              action={addPm}
              submit="Add PM"
              fields={[
                { name: "fullName", label: "Full name", autoComplete: "off" },
                { name: "bsId", label: "BS ID", autoComplete: "off" },
                { name: "email", label: "BS email", type: "email", autoComplete: "off" },
                { name: "password", label: "Temporary password (at least 8 characters)", type: "password", autoComplete: "new-password" },
              ]}
            />
          </div>
        </details>
      </section>
      <PhotoCard userId={pm.id} />
      <PasswordCard />
      <section className="card space-y-3">
        <h2>Reset a user’s password</h2>
        <p className="text-sm text-slate-600">For someone who forgot their password.</p>
        <ActionForm
          action={resetPassword}
          submit="Reset password"
          fields={[
            { name: "email", label: "User: type a name or email", suggestions: users.map((u) => ({ value: u.email, name: u.fullName })) },
            { name: "password", label: "New password for them", type: "password", autoComplete: "new-password" },
            { name: "confirmPassword", label: "New password again", type: "password", autoComplete: "new-password" },
          ]}
        />
      </section>
    </div>
  );
}
