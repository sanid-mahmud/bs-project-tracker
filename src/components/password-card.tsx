import { changePassword } from "@/app/actions/account";
import { ActionForm } from "./forms";

export function PasswordCard() {
  return (
    <section className="card space-y-3">
      <h2>Change password</h2>
      <ActionForm
        action={changePassword}
        submit="Change password"
        fields={[
          { name: "currentPassword", label: "Current password", type: "password", autoComplete: "current-password" },
          { name: "password", label: "New password", type: "password", autoComplete: "new-password" },
          { name: "confirmPassword", label: "New password again", type: "password", autoComplete: "new-password" },
        ]}
      />
    </section>
  );
}
