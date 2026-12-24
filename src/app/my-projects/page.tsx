import { MyProjects } from "@/components/my-projects";
import { requireUser } from "@/lib/guard";

export default async function MyProjectsPage() {
  const user = await requireUser();
  return (
    <div className="space-y-4">
      <h1>My Projects</h1>
      <MyProjects userId={user.id} history={false} />
    </div>
  );
}
