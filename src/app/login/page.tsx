import Link from "next/link";
import { redirect } from "next/navigation";
import { login } from "../actions/account";
import { ActionForm } from "@/components/forms";
import { Logo } from "@/components/ui";
import { currentUser } from "@/lib/guard";

const STEPS = [
  ["Sign up", "with your BS email and BS ID"],
  ["Add your projects", "create one, join one, or accept an invitation"],
  ["Keep it up to date", "role, work, last date and Git link"],
  ["Finished", "past the last date, it is kept in history"],
];

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  if (await currentUser()) redirect("/");
  const { created, changed } = await searchParams;
  return (
    <div className="mx-auto grid max-w-4xl items-center gap-8 py-6 lg:min-h-[80vh] lg:grid-cols-2 lg:gap-14">
      <section className="order-2 space-y-6 lg:order-1">
        <div className="hidden lg:block"><Logo large /></div>
        <p className="text-2xl leading-snug font-bold tracking-tight text-slate-900">Who is working on which project, in one place.</p>
        <ol className="space-y-3">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="flex gap-3">
              <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${["bg-blue-100 text-blue-700", "bg-violet-100 text-violet-700", "bg-amber-100 text-amber-700", "bg-emerald-100 text-emerald-700"][i]}`}>{i + 1}</span>
              <p className="text-sm text-slate-500"><b className="block text-slate-800">{title}</b>{text}</p>
            </li>
          ))}
        </ol>
        <p className="border-t border-slate-200 pt-4 text-sm text-slate-500">
          The Project Manager sees every project and person, and can create projects, invite people and download Excel.
        </p>
      </section>

      <div className="order-1 space-y-6 lg:order-2">
        <div className="flex justify-center lg:hidden"><Logo large /></div>
        <div className="card mx-auto w-full max-w-sm space-y-4 sm:p-7">
          <h1>Log in</h1>
          {created && <p className="text-sm text-green-700">Account created. Log in now.</p>}
          {changed && <p className="text-sm text-green-700">Password changed. Log in with the new one.</p>}
          <ActionForm
            action={login}
            submit="Log in"
            fields={[
              { name: "email", label: "BS email", type: "email", autoComplete: "username" },
              { name: "password", label: "Password", type: "password", autoComplete: "current-password" },
            ]}
          />
          <p className="text-sm">No account? <Link href="/signup" className="font-semibold text-blue-700 underline">Sign up</Link></p>
        </div>
      </div>
    </div>
  );
}
