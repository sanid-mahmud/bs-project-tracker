import { changeName } from "../actions/account";
import { ActionForm } from "@/components/forms";
import { PhotoCard } from "@/components/photo-card";
import { PasswordCard } from "@/components/password-card";
import { departmentOf } from "@/lib/department";
import { requireUser } from "@/lib/guard";
import { DEPARTMENT_LABELS } from "@/lib/shared";

export default async function SettingsPage() {
  const user = await requireUser();
  const department = await departmentOf(user.id);
  return (
    <div className="mx-auto max-w-md space-y-5">
      <h1>Settings</h1>
      <PhotoCard userId={user.id} />
      <section className="card space-y-3">
        <h2>Your details</h2>
        <p className="text-sm text-slate-500">
          BS ID: {user.bsId} · {user.email}<br />Department: {department ? DEPARTMENT_LABELS[department] : "Not set"} (only the PM can change it)
        </p>
        <ActionForm action={changeName} submit="Save name" initial={{ fullName: user.fullName }} fields={[{ name: "fullName", label: "Full name" }]} />
      </section>
      <PasswordCard />
    </div>
  );
}
