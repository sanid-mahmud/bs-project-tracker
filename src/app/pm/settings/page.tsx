import { resetPassword } from "@/app/actions/pm";
import { ActionForm } from "@/components/forms";
import { PasswordCard } from "@/components/password-card";
import { PhotoCard } from "@/components/photo-card";
import { db } from "@/lib/db";
import { requirePm } from "@/lib/guard";

export default async function PmSettingsPage() {
  const pm = await requirePm();
  const users = await db.user.findMany({ where: { role: "USER", archivedAt: null }, select: { email: true, fullName: true }, orderBy: { fullName: "asc" } });
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1>Settings</h1>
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
