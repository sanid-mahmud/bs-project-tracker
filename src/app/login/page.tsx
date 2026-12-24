import Link from "next/link";
import { redirect } from "next/navigation";
import { login } from "../actions/account";
import { ActionForm } from "@/components/forms";
import { Logo } from "@/components/ui";
import { currentUser } from "@/lib/guard";

const STEPS = [
  ["Create your account", "Register with your full name, BS ID, BS email and department, then sign in."],
  ["Add your projects", "Join an existing project with “Add in a project” (subject to PM approval), or register a new one with “Create new project”, including your role and timeline. Invitations can be accepted directly from your Dashboard."],
  ["Keep details current", "Use “Edit” to update a project’s timeline, description or links. When your contribution is complete, mark it “Completed” in “My Projects”."],
  ["Review your history", "Projects past their last date move to “Finished Projects” automatically, preserving your work record."],
];

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  if (await currentUser()) redirect("/");
  const { created, changed } = await searchParams;
  return (
    // on a wide screen everything fits in one view, without scrolling
    <div className="flex items-center justify-center lg:min-h-[calc(100dvh-2.5rem)]">
      <div className="grid w-full max-w-6xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10 lg:h-[calc(100dvh-2.5rem)] lg:max-h-[46rem] lg:min-h-[33rem] lg:grid-cols-[1.45fr_1fr]">
        <section className="order-2 flex min-h-0 flex-col bg-[#0e0807] text-white lg:order-1">
          {/* the Brain Station 23 office */}
          <div className="relative h-48 lg:h-auto lg:min-h-0 lg:flex-1">
            <img src="/office.jpg" alt="Brain Station 23 office" className="absolute inset-0 h-full w-full object-cover" />
            <div aria-hidden className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0e0807] to-transparent" />
          </div>
          <div className="space-y-3 px-6 pt-1 pb-5">
            <p className="text-xl leading-snug font-bold tracking-tight">
              Who is working on which project, <span className="text-[#00a7e1]">in one place.</span>
            </p>
            <ol className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {STEPS.map(([title, text], i) => (
                <li key={title} className="flex gap-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#00a7e1] text-xs font-bold text-white">{i + 1}</span>
                  <p className="text-xs leading-relaxed text-slate-300"><b className="block text-sm text-white">{title}</b>{text}</p>
                </li>
              ))}
            </ol>
            <p className="border-t border-white/15 pt-3 text-xs leading-relaxed text-slate-400">
              Project Managers see all projects and members, can create projects, invite people and export to Excel. Forgot your password? Ask your Project Manager to reset it.
            </p>
          </div>
        </section>

        <div className="order-1 flex flex-col justify-center overflow-y-auto p-7 sm:p-10 lg:order-2">
          <div className="mx-auto w-full max-w-sm space-y-4 [&_form_.btn]:w-full">
            <div className="flex justify-center pb-3"><Logo large /></div>
            <div>
              <h1>Log in</h1>
              <p className="mt-1 text-sm text-slate-500">Welcome back. Sign in with your BS email.</p>
            </div>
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
            <p className="border-t border-slate-100 pt-4 text-center text-sm">No account? <Link href="/signup" className="font-semibold text-blue-700 underline">Sign up</Link></p>
          </div>
        </div>
      </div>
    </div>
  );
}
