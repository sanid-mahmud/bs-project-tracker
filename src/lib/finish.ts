import { db } from "./db";
import { today } from "./shared";

/** Finishes whole projects. The same moment marks which entries this completed, so reopening can undo only those. */
export async function finishProjects(keys: string[]) {
  if (!keys.length) return;
  const at = new Date();
  const where = { projectNameKey: { in: keys }, projectArchivedAt: null };
  await db.$transaction([
    db.projectEntry.updateMany({ where: { ...where, completedAt: null }, data: { completedAt: at } }),
    db.projectEntry.updateMany({ where, data: { projectArchivedAt: at } }),
  ]);
}

/**
 * A project finishes by itself once nobody has an open entry on it that runs to today or later.
 * One person's part that is past its last date moves to their history even while others carry on.
 */
export async function finishEnded() {
  const [all, running] = await Promise.all([
    db.projectEntry.findMany({ where: { projectArchivedAt: null }, distinct: ["projectNameKey"], select: { projectNameKey: true } }),
    db.projectEntry.findMany({
      where: { projectArchivedAt: null, completedAt: null, lastDate: { gte: new Date(`${today()}T00:00:00Z`) } },
      distinct: ["projectNameKey"],
      select: { projectNameKey: true },
    }),
  ]);
  const open = new Set(running.map((e) => e.projectNameKey));
  await finishProjects(all.map((e) => e.projectNameKey).filter((k) => !open.has(k)));
  // after finishing, so that reopening a project still finds what finishing completed
  await db.projectEntry.updateMany({
    where: { completedAt: null, lastDate: { lt: new Date(`${today()}T00:00:00Z`) } },
    data: { completedAt: new Date() },
  });
}
