import { db } from "./db";
import type { KnownName } from "./shared";

/** Every project name that is already in use. Only names leave here, never who is on them. */
export async function projectNames(userId?: string): Promise<KnownName[]> {
  const [entries, planned] = await Promise.all([
    db.projectEntry.findMany({
      where: { OR: [{ user: { archivedAt: null } }, { projectArchivedAt: { not: null } }] },
      select: { userId: true, projectName: true, projectNameKey: true, projectArchivedAt: true },
    }),
    db.project.findMany({ select: { nameKey: true, name: true } }),
  ]);
  const names = new Map<string, KnownName>(planned.map((p) => [p.nameKey, { key: p.nameKey, name: p.name }]));
  for (const e of entries) {
    const known = names.get(e.projectNameKey) ?? { key: e.projectNameKey, name: e.projectName };
    if (e.projectArchivedAt) known.finished = true;
    if (e.userId === userId) known.mine = true;
    names.set(known.key, known);
  }
  return [...names.values()].sort((a, b) => a.key.localeCompare(b.key));
}
