import type { Department } from "../generated/prisma/enums";
import { db } from "./db";

/** A person has one department, so choosing it updates all of their entries too. */
export async function setDepartment(userId: string, department: Department) {
  await db.$transaction([
    db.user.update({ where: { id: userId }, data: { department } }),
    db.projectEntry.updateMany({ where: { userId, NOT: { department } }, data: { department } }),
  ]);
}

/** Their department, or what their latest entry says if they have not chosen one since this was added. */
export async function departmentOf(userId: string): Promise<Department | undefined> {
  const user = await db.user.findUnique({ where: { id: userId }, select: { department: true } });
  if (user?.department) return user.department;
  const last = await db.projectEntry.findFirst({ where: { userId }, orderBy: { updatedAt: "desc" }, select: { department: true } });
  return last?.department;
}
