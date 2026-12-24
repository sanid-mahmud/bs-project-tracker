"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireLogin, requirePm } from "@/lib/guard";
import { addMember } from "@/lib/join";

export async function decideRequest(form: FormData) {
  await requirePm();
  const request = await db.joinRequest.findFirst({ where: { id: String(form.get("id")), status: "PENDING", user: { archivedAt: null } } });
  if (!request) return;
  let accepted = form.get("answer") === "accept";
  // already a member, or the project is no longer running: nothing to add
  if (accepted && !(await db.projectEntry.findFirst({ where: { userId: request.userId, projectNameKey: request.projectNameKey } })))
    accepted = await addMember(request.userId, request.projectNameKey, request.projectRole, request.roleText, request.work);
  await db.joinRequest.update({ where: { id: request.id }, data: { status: accepted ? "ACCEPTED" : "REJECTED", seenByUser: false } });
  revalidatePath("/", "layout");
}

export async function markSeen() {
  const user = await requireLogin();
  // plain SQL, so that reading a notification does not change the time it shows
  if (user.role === "PM") await db.$executeRaw`UPDATE "JoinRequest" SET "seenByPm" = true WHERE status IN ('JOINED', 'CREATED') AND NOT "seenByPm"`;
  else await db.$executeRaw`UPDATE "JoinRequest" SET "seenByUser" = true WHERE "userId" = ${user.id} AND status IN ('ACCEPTED', 'REJECTED') AND NOT "seenByUser"`;
  revalidatePath("/", "layout");
}
