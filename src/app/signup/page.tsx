import Link from "next/link";
import { redirect } from "next/navigation";
import { signUp } from "../actions/account";
import { ActionForm } from "@/components/forms";
import { Logo } from "@/components/ui";
import { currentUser } from "@/lib/guard";
import { DEPARTMENT_LABELS, EMAIL_DOMAIN } from "@/lib/shared";

export default async function SignUpPage() {
  if (await currentUser()) redirect("/");
  return (
    <div className="mx-auto max-w-md space-y-6 pt-6">
      <div className="flex justify-center"><Logo large /></div>
      <div className="card space-y-4 sm:p-7">
      <h1>Sign up</h1>
      <p className="text-sm text-slate-500">Choose a new password for this site. Do not use your office email password.</p>
      <ActionForm
        action={signUp}
        submit="Create account"
        fields={[
          { name: "fullName", label: "Full name", autoComplete: "name" },
          { name: "bsId", label: "BS ID" },
          { name: "email", label: `BS email (@${EMAIL_DOMAIN})`, type: "email", autoComplete: "username" },
          { name: "department", label: "Department", options: Object.entries(DEPARTMENT_LABELS) },
          { name: "password", label: "Password (8+ characters)", type: "password", autoComplete: "new-password" },
          { name: "confirmPassword", label: "Password again", type: "password", autoComplete: "new-password" },
        ]}
      />
      <p className="text-sm">Have an account? <Link href="/login" className="text-blue-700 underline">Log in</Link></p>
      </div>
    </div>
  );
}
