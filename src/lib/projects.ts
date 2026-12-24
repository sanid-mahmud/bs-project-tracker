import { projectColors } from "./colors";
import { db } from "./db";
import { DEPARTMENT_LABELS, isoDate, roleLabel, today } from "./shared";

const initials = (name: string) => {
  const words = name.trim().split(/\s+/);
  return (words.length > 1 ? words[0][0] + words[1][0] : words[0].slice(0, 2)).toUpperCase();
};

/** Projects, one per name: the active ones, or the archived ones with everyone who was ever on them. */
export async function getProjects({ userId, only, archived }: { userId?: string; only?: string[]; archived?: boolean } = {}) {
  const active = { completedAt: null, user: { archivedAt: null } };
  const wanted = archived ? { projectArchivedAt: { not: null } } : active;
  let keys = only;
  if (userId) {
    const mine = await db.projectEntry.findMany({ where: { ...active, userId }, select: { projectNameKey: true } });
    keys = mine.map((e) => e.projectNameKey).filter((k) => !only || only.includes(k));
  }

  // No email here. A note is one person's own: the page shows it to the PM only.
  const entries = await db.projectEntry.findMany({
    where: { ...wanted, projectNameKey: keys ? { in: keys } : undefined },
    select: {
      id: true, userId: true, projectName: true, projectNameKey: true, projectRole: true, roleText: true, department: true,
      startDate: true, lastDate: true, note: true, projectArchivedAt: true, gitLink: true, description: true, updatedAt: true, user: { select: { fullName: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  const groups = new Map<string, typeof entries>();
  for (const e of entries) groups.set(e.projectNameKey, [...(groups.get(e.projectNameKey) ?? []), e]);

  // projects the PM set up: their details fill in until members bring their own
  const planned = new Map((await db.project.findMany({ where: { nameKey: keys ? { in: keys } : undefined } })).map((p) => [p.nameKey, p]));
  if (!userId && !archived) {
    const finished = await db.projectEntry.findMany({ where: { projectNameKey: { in: [...planned.keys()] }, projectArchivedAt: { not: null } }, select: { projectNameKey: true } });
    const over = new Set(finished.map((e) => e.projectNameKey));
    for (const [key, p] of planned) if (!groups.has(key) && !over.has(key) && isoDate(p.lastDate) >= today()) groups.set(key, []);
  }

  const [colorOf, added] = await Promise.all([
    projectColors(),
    db.projectLink.findMany({ where: { projectNameKey: { in: [...groups.keys()] } }, orderBy: { createdAt: "asc" } }),
  ]);
  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([key, team]) => {
    // members may each write a description: the latest one is shown
    const described = team.filter((e) => e.description).sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
    const plan = planned.get(key);
    const name = team[0]?.projectName ?? plan!.name;
    const gitLinks = [...new Set(team.length ? team.map((e) => e.gitLink) : [plan!.gitLink])].filter(Boolean);
    return {
      key,
      name,
      initials: initials(name),
      color: colorOf(key).soft,
      edge: colorOf(key).edge,
      start: isoDate(team.length ? new Date(Math.min(...team.map((e) => e.startDate.getTime()))) : plan!.startDate),
      end: isoDate(team.length ? new Date(Math.max(...team.map((e) => e.lastDate.getTime()))) : plan!.lastDate),
      description: described[0]?.description ?? plan?.description ?? "",
      archivedAt: archived ? (team[0]?.projectArchivedAt ?? null) : null,
      // the members' Git links first, then the ones added on the project page
      links: [...new Set([...gitLinks, ...added.filter((l) => l.projectNameKey === key).map((l) => l.url)])],
      added: added.filter((l) => l.projectNameKey === key),
      gitLinks,
      members: team.map((e) => ({
        id: e.id, userId: e.userId, role: roleLabel(e), department: DEPARTMENT_LABELS[e.department],
        start: isoDate(e.startDate), last: isoDate(e.lastDate), note: e.note ?? "", name: e.user.fullName, detail: `${roleLabel(e)} · ${DEPARTMENT_LABELS[e.department]}`,
      })),
    };
  });
}

export type ProjectInfo = Awaited<ReturnType<typeof getProjects>>[number];
