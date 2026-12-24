import Link from "next/link";
import { JoinForm } from "@/components/join-form";
import { ProjectForm } from "@/components/project-form";
import { requireUser } from "@/lib/guard";

export default async function NewProjectPage({ searchParams }: { searchParams: Promise<{ join?: string; name?: string }> }) {
  const user = await requireUser();
  const { join: joining, name } = await searchParams;
  const join = Boolean(joining);
  return (
    <div className="card mx-auto max-w-lg space-y-4">
      <h1>{join ? "Add in a project" : "Create new project"}</h1>
      <p className="text-sm text-slate-600">
        {join ? "Join a project, running or finished. If you were not invited, the PM has to accept first. " : "Start a project that is not in the list yet. "}
        <Link href={join ? "/projects/new" : "/projects/new?join=1"} className="text-blue-700 underline">{join ? "Create new project" : "Add an existing one"}</Link>
      </p>
      {join ? <JoinForm userId={user.id} name={name} /> : <ProjectForm mode="create" />}
    </div>
  );
}
