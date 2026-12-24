import { redirect } from "next/navigation";
import { cache } from "react";
import { auth, passwordVersion } from "@/auth";
import { db } from "./db";
import { finishEnded } from "./finish";

/** The logged-in account, re-read from the database on every request. */
export const currentUser = cache(async () => {
  const session = (await auth()) as { uid?: string; pv?: string } | null;
  if (!session?.uid) return null;
  const user = await db.user.findUnique({ where: { id: session.uid } });
  if (!user || user.archivedAt || passwordVersion(user.passwordHash) !== session.pv) return null;
  // checked whenever someone uses the site, so no scheduled job is needed
  await finishEnded();
  return user;
});

export async function requireLogin() {
  return (await currentUser()) ?? redirect("/login");
}

export async function requireUser() {
  const user = await requireLogin();
  return user.role === "USER" ? user : redirect("/pm");
}

export async function requirePm() {
  const user = await requireLogin();
  return user.role === "PM" ? user : redirect("/projects");
}
