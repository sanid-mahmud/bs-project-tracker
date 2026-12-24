import { PmFilters, PmTable } from "@/components/pm-projects";
import { requirePm } from "@/lib/guard";
import type { Filters } from "@/lib/pm";

export default async function PmUsersPage({ searchParams }: { searchParams: Promise<Filters> }) {
  await requirePm();
  const params = await searchParams;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>All Users</h1>
        <a href={`/pm/export?${new URLSearchParams(params as Record<string, string>)}`} className="btn">Download Excel</a>
      </div>
      <PmFilters params={params} base="/pm/users" />
      <PmTable params={params} history={false} />
    </div>
  );
}
