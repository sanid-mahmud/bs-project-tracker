import { MyProjects } from "@/components/my-projects";
import { requireUser } from "@/lib/guard";

export default async function HistoryPage() {
  const user = await requireUser();
  return (
    <div className="space-y-4">
      <h1>Finished Projects</h1>
      <MyProjects userId={user.id} history />
    </div>
  );
}
