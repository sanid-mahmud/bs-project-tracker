import { db } from "./db";
import { today } from "./shared";

export type Notice = {
  id: string;
  userId?: string; // whose picture is shown
  who: string;
  action: string;
  project: string;
  at?: string; // ISO time, when it is known
  tone: "new" | "join" | "ask" | "yes" | "no";
  isNew: boolean;
  join?: string; // link to the join form
  decide?: string; // join request waiting for the PM
};

/** `all` gives the whole history; the bell only needs the latest ones. */
export async function notices(user: { id: string; email: string; role: "PM" | "USER" }, all = false): Promise<Notice[]> {
  if (user.role === "PM") {
    const requests = await db.joinRequest.findMany({
      where: { status: { in: ["PENDING", "JOINED", "CREATED"] }, user: { archivedAt: null } },
      include: { user: { select: { fullName: true } } },
      orderBy: { updatedAt: "desc" },
      take: all ? undefined : 30,
    });
    return requests.map((r) => {
      const base = { id: r.id, userId: r.userId, who: r.user.fullName, project: r.projectName, at: r.updatedAt.toISOString() };
      if (r.status === "PENDING") return { ...base, action: "wants to join", tone: "ask" as const, isNew: true, decide: r.id };
      const created = r.status === "CREATED";
      return { ...base, action: created ? "created a new project" : "joined", tone: created ? ("new" as const) : ("join" as const), isNew: !r.seenByPm };
    });
  }

  const [asked, mine, decided, pms] = await Promise.all([
    db.project.findMany({ where: { invitedEmails: { has: user.email }, lastDate: { gte: new Date(today()) } }, orderBy: { createdAt: "desc" } }),
    db.projectEntry.findMany({ where: { OR: [{ userId: user.id }, { projectArchivedAt: { not: null } }] }, select: { projectNameKey: true } }),
    db.joinRequest.findMany({ where: { userId: user.id, status: { in: ["ACCEPTED", "REJECTED"] } }, orderBy: { updatedAt: "desc" }, take: all ? undefined : 10 }),
    db.user.findMany({ where: { role: "PM" }, select: { id: true, fullName: true }, take: 2 }),
  ]);
  const done = new Set(mine.map((e) => e.projectNameKey));
  // with several PMs it is not recorded which one decided, so no name is claimed
  const pm = pms.length === 1 ? pms[0] : undefined;
  const from = { userId: pm?.id, who: pm?.fullName ?? "The PM" };
  return [
    ...asked
      .filter((p) => !done.has(p.nameKey))
      .map((p) => ({ ...from, id: p.nameKey, action: "invited you to", project: p.name, tone: "ask" as const, isNew: true, join: `/projects/new?join=1&name=${encodeURIComponent(p.name)}` })),
    ...decided.map((r) => {
      const yes = r.status === "ACCEPTED";
      return { ...from, id: r.id, action: yes ? "added you to" : "did not accept your request to join", project: r.projectName, at: r.updatedAt.toISOString(), tone: yes ? ("yes" as const) : ("no" as const), isNew: !r.seenByUser };
    }),
  ];
}
