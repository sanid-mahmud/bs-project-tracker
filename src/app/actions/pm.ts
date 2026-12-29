"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { setDepartment } from "@/lib/department";
import { finishProjects } from "@/lib/finish";
import { requireLogin, requirePm } from "@/lib/guard";
import { projectNames } from "@/lib/names";
import { looseKey, nameKey, today } from "@/lib/shared";
import * as v from "@/lib/validation";

// The PM can act on User accounts only.
const userWhere = (id: string) => ({ id, role: "USER" as const });

async function setArchived(form: FormData, archivedAt: Date | null) {
  await requirePm();
  await db.user.updateMany({ where: userWhere(String(form.get("id"))), data: { archivedAt } });
  revalidatePath("/", "layout");
}

export async function archiveUser(form: FormData) {
  await setArchived(form, new Date());
}

export async function restoreUser(form: FormData) {
  await setArchived(form, null);
}

/** For a User who forgot theirs: the PM sets a new one and tells them. */
export async function resetPassword(_: v.FormState, form: FormData): Promise<v.FormState> {
  await requirePm();
  const values = v.formValues(form);
  const parsed = v.passwordResetSchema.safeParse(values);
  // passwords are never sent back to the page
  if (!parsed.success) return v.fail({ email: values.email ?? "" }, v.fieldErrors(parsed.error));
  const person = await db.user.findFirst({ where: { email: parsed.data.email, role: "USER", archivedAt: null }, select: { id: true, fullName: true } });
  if (!person) return v.fail({ email: values.email }, { email: "No user has this email. Pick one of the suggestions." });
  await db.user.update({ where: { id: person.id }, data: { passwordHash: await bcrypt.hash(parsed.data.password, 12) } });
  return { message: `New password saved for ${person.fullName}. Tell them, and ask them to change it in Settings.` };
}

/** Only a PM can make another PM; the new one sees and does everything a PM does. */
export async function addPm(_: v.FormState, form: FormData): Promise<v.FormState> {
  await requirePm();
  const values = v.formValues(form);
  const parsed = v.newPmSchema.safeParse(values);
  // passwords are never sent back to the page
  const typed = { fullName: values.fullName ?? "", bsId: values.bsId ?? "", email: values.email ?? "" };
  if (!parsed.success) return v.fail(typed, v.fieldErrors(parsed.error));
  const { password, ...person } = parsed.data;
  if (await db.user.findUnique({ where: { email: person.email }, select: { id: true } })) return v.fail(typed, { email: "An account already uses this email" });
  if (await db.user.findUnique({ where: { bsId: person.bsId }, select: { id: true } })) return v.fail(typed, { bsId: "An account already uses this BS ID" });
  try {
    await db.user.create({ data: { ...person, role: "PM", passwordHash: await bcrypt.hash(password, 12) } });
  } catch {
    return v.fail(typed, { email: "An account already uses this email or BS ID" });
  }
  revalidatePath("/pm/settings");
  return { message: `${person.fullName} is now a PM. Give them the temporary password, and ask them to change it in Settings.` };
}

// A project is every entry that shares its name key, so these act on all of them.

/** The dates that differ from what the project shows now, so saving a new name leaves everyone's dates alone. */
async function changedDates(projectNameKey: string, startDate?: string, lastDate?: string) {
  if (!startDate || !lastDate) return {};
  const valid = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d));
  if (!valid(startDate) || !valid(lastDate)) return { error: "Choose both dates" };
  if (startDate > lastDate) return { error: "The last date cannot be before the start date" };
  const team = await db.projectEntry.findMany({ where: { projectNameKey, completedAt: null, user: { archivedAt: null } }, select: { startDate: true, lastDate: true } });
  const plan = team.length ? null : await db.project.findUnique({ where: { nameKey: projectNameKey } });
  const day = (time: number) => new Date(time).toISOString().slice(0, 10);
  const shownStart = team.length ? day(Math.min(...team.map((e) => e.startDate.getTime()))) : plan && day(plan.startDate.getTime());
  const shownLast = team.length ? day(Math.max(...team.map((e) => e.lastDate.getTime()))) : plan && day(plan.lastDate.getTime());
  return {
    start: startDate !== shownStart ? new Date(startDate) : undefined,
    last: lastDate !== shownLast ? new Date(lastDate) : undefined,
  };
}

/** The PM may edit any project; a User only one they are on now. */
export async function editProject(_: v.FormState, form: FormData): Promise<v.FormState> {
  const user = await requireLogin();
  const values = v.formValues(form);
  if (user.role !== "PM" && !(await db.projectEntry.findFirst({ where: { projectNameKey: values.key, userId: user.id, completedAt: null }, select: { id: true } })))
    return v.fail(values, { projectName: "You cannot edit this project" });
  const parsed = v.projectEditSchema.safeParse(values);
  if (!parsed.success) return v.fail(values, v.fieldErrors(parsed.error));
  const { projectName, description } = parsed.data;
  const oldKey = values.key;
  const key = nameKey(projectName);

  const twin = key !== oldKey && (await projectNames()).some((p) => p.key !== oldKey && looseKey(p.name) === looseKey(projectName));
  if (key !== oldKey && (twin || (await db.projectEntry.findFirst({ where: { projectNameKey: key } })) || (await db.project.findUnique({ where: { nameKey: key } }))))
    return v.fail(values, { projectName: "Another project already has this name" });
  // the PM and the members set these for the whole team
  const dates = await changedDates(oldKey, values.startDate, values.lastDate);
  if ("error" in dates) return v.fail(values, { lastDate: dates.error! });
  const { start, last } = dates;
  const open = { projectNameKey: oldKey, completedAt: null, projectArchivedAt: null };
  if (start) await db.projectEntry.updateMany({ where: open, data: { startDate: start } });
  if (last) {
    await db.projectEntry.updateMany({ where: { ...open, startDate: { gt: last } }, data: { startDate: last } });
    await db.projectEntry.updateMany({ where: open, data: { lastDate: last } });
  }
  if (start || last) await db.project.updateMany({ where: { nameKey: oldKey }, data: { startDate: start, lastDate: last } });
  await db.projectEntry.updateMany({
    where: { projectNameKey: oldKey },
    data: { projectName, projectNameKey: key, description: description || null },
  });
  await db.projectLink.updateMany({ where: { projectNameKey: oldKey }, data: { projectNameKey: key } });
  await db.joinRequest.updateMany({ where: { projectNameKey: oldKey }, data: { projectNameKey: key, projectName } });
  await db.project.updateMany({ where: { nameKey: oldKey }, data: { nameKey: key, name: projectName, description: description || null } });
  revalidatePath("/", "layout");
  redirect(`/project?name=${encodeURIComponent(key)}`);
}

/** The PM takes one person off a project; the rest of the team is not touched. */
export async function removeMember(form: FormData) {
  await requirePm();
  const entry = await db.projectEntry.findUnique({ where: { id: String(form.get("id")) }, include: { user: { select: { email: true } } } });
  if (!entry) return;
  const key = entry.projectNameKey;
  await db.projectEntry.delete({ where: { id: entry.id } });
  // so they can ask to join again, and an old invitation does not let them straight back in
  await db.joinRequest.deleteMany({ where: { userId: entry.userId, projectNameKey: key } });
  const plan = await db.project.findUnique({ where: { nameKey: key } });
  if (plan) await db.project.update({ where: { nameKey: key }, data: { invitedEmails: plan.invitedEmails.filter((e) => e !== entry.user.email) } });

  const left = await db.projectEntry.count({ where: { projectNameKey: key } });
  // taking the last person off a running project must not delete the project itself
  if (!left && !entry.projectArchivedAt && !plan) {
    const { projectName, description, startDate, lastDate, gitLink } = entry;
    await db.project.create({ data: { nameKey: key, name: projectName, description, startDate, lastDate, gitLink } });
  }
  // a finished project with nobody in its history is gone
  if (!left && entry.projectArchivedAt) await db.project.deleteMany({ where: { nameKey: key } });
  revalidatePath("/", "layout");
  if (!left && entry.projectArchivedAt) redirect("/pm/finished");
}

/** For a project made by mistake: removes it for everyone. The PM or a member may. */
export async function deleteWholeProject(form: FormData) {
  const user = await requireLogin();
  const key = String(form.get("id"));
  if (user.role !== "PM" && !(await db.projectEntry.findFirst({ where: { projectNameKey: key, userId: user.id, completedAt: null }, select: { id: true } }))) return;
  await db.$transaction([
    db.projectEntry.deleteMany({ where: { projectNameKey: key } }),
    db.projectLink.deleteMany({ where: { projectNameKey: key } }),
    db.joinRequest.deleteMany({ where: { projectNameKey: key } }),
    db.project.deleteMany({ where: { nameKey: key } }),
  ]);
  revalidatePath("/", "layout");
  redirect(user.role === "PM" ? "/pm" : "/projects");
}

export async function finishProject(form: FormData) {
  await requirePm();
  await finishProjects([String(form.get("id"))]);
  revalidatePath("/", "layout");
  redirect("/pm/finished");
}

export async function reopenProject(_: v.FormState, form: FormData): Promise<v.FormState> {
  await requirePm();
  const values = v.formValues(form);
  const projectNameKey = values.key;
  const lastDate = values.lastDate ?? "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(lastDate) || lastDate < today())
    return v.fail(values, { lastDate: "Choose today or a later date" });
  const entry = await db.projectEntry.findFirst({ where: { projectNameKey, projectArchivedAt: { not: null } } });
  if (!entry) return {};

  // reopen the entries that finishing completed; if everyone had already completed theirs, reopen all
  const byFinish = { projectNameKey, completedAt: entry.projectArchivedAt };
  const reopened = (await db.projectEntry.count({ where: byFinish })) ? byFinish : { projectNameKey };
  const until = new Date(lastDate);
  await db.$transaction([
    db.projectEntry.updateMany({ where: { ...reopened, lastDate: { lt: until } }, data: { lastDate: until } }),
    db.projectEntry.updateMany({ where: reopened, data: { completedAt: null } }),
    db.projectEntry.updateMany({ where: { projectNameKey }, data: { projectArchivedAt: null } }),
  ]);
  revalidatePath("/", "layout");
  redirect(`/project?name=${encodeURIComponent(projectNameKey)}`);
}

/** Brings back one person's completed entry while the project is still running. PM only. */
export async function reactivateEntry(form: FormData) {
  await requirePm();
  const entry = await db.projectEntry.findFirst({ where: { id: String(form.get("id")), projectArchivedAt: null } });
  if (!entry) return;
  // a passed last date would finish it again at once, so it takes the running project's last date
  const latest = await db.projectEntry.findFirst({ where: { projectNameKey: entry.projectNameKey, completedAt: null }, orderBy: { lastDate: "desc" } });
  const lastDate = latest && latest.lastDate > entry.lastDate ? latest.lastDate : entry.lastDate;
  await db.projectEntry.update({ where: { id: entry.id }, data: { completedAt: null, lastDate } });
  revalidatePath("/", "layout");
}

/** A User picks their department at signup; after that only the PM changes it. */
export async function changeDepartment(_: v.FormState, form: FormData): Promise<v.FormState> {
  await requirePm();
  const values = v.formValues(form);
  const parsed = v.department.safeParse(values.department);
  if (!parsed.success) return v.fail(values, { department: parsed.error.issues[0].message });
  if (!(await db.user.findFirst({ where: userWhere(values.userId) }))) return v.fail(values, { department: "No such person" });
  await setDepartment(values.userId, parsed.data);
  revalidatePath("/", "layout");
  return { values: { department: parsed.data }, message: "Department saved." };
}
