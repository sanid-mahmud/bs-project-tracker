import { db } from "./db";
import { today } from "./shared";

export type Notice = {
  id: string;
  text: string;
  isNew: boolean;
  join?: string; // link to the join form
  decide?: string; // join request waiting for the PM
};

export async function notices(user: { id: string; email: string; role: "PM" | "USER" }): Promise<Notice[]> {
  if (user.role === "PM") {
    const requests = await db.joinRequest.findMany({
      where: { status: { in: ["PENDING", "JOINED", "CREATED"] }, user: { archivedAt: null } },
      include: { user: { select: { fullName: true } } },
      orderBy: { updatedAt: "desc" },
      take: 30,
    });
    return requests.map((r) =>
      r.status === "PENDING"
        ? { id: r.id, text: `${r.user.fullName} wants to join “${r.projectName}”.`, isNew: true, decide: r.id }
        : { id: r.id, text: `${r.user.fullName} ${r.status === "CREATED" ? "created a new project" : "joined"} “${r.projectName}”.`, isNew: !r.seenByPm },
    );
  }

  const [asked, mine, decided, pm] = await Promise.all([
    db.project.findMany({ where: { invitedEmails: { has: user.email }, lastDate: { gte: new Date(today()) } }, orderBy: { createdAt: "desc" } }),
    db.projectEntry.findMany({ where: { OR: [{ userId: user.id }, { projectArchivedAt: { not: null } }] }, select: { projectNameKey: true } }),
    db.joinRequest.findMany({ where: { userId: user.id, status: { in: ["ACCEPTED", "REJECTED"] } }, orderBy: { updatedAt: "desc" }, take: 10 }),
    db.user.findFirst({ where: { role: "PM" }, select: { fullName: true } }),
  ]);
  const done = new Set(mine.map((e) => e.projectNameKey));
  return [
    ...asked
      .filter((p) => !done.has(p.nameKey))
      .map((p) => ({ id: p.nameKey, text: `${pm?.fullName ?? "The PM"} invited you to “${p.name}”.`, isNew: true, join: `/projects/new?join=1&name=${encodeURIComponent(p.name)}` })),
    ...decided.map((r) => ({
      id: r.id,
      text: r.status === "ACCEPTED" ? `You were added to “${r.projectName}”.` : `Your request to join “${r.projectName}” was not accepted.`,
      isNew: !r.seenByUser,
    })),
  ];
}
