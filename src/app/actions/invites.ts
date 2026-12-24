"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requirePm } from "@/lib/guard";
import { projectNames } from "@/lib/names";
import { looseKey, nameKey, today } from "@/lib/shared";
import * as v from "@/lib/validation";

export async function createProject(_: v.FormState, form: FormData): Promise<v.FormState> {
  await requirePm();
  const values = v.formValues(form);
  const parsed = v.newProjectSchema.safeParse(values);
  if (!parsed.success) return v.fail(values, v.fieldErrors(parsed.error));
  const invites = v.parseInvites(values.invites ?? "");
  if (invites.error) return v.fail(values, { invites: invites.error });

  const { projectName, description, startDate, lastDate, gitLink } = parsed.data;
  if (lastDate < today()) return v.fail(values, { lastDate: "Choose today or a later date" });
  const key = nameKey(projectName);
  const taken =
    (await projectNames()).some((p) => looseKey(p.name) === looseKey(projectName)) ||
    (await db.projectEntry.findFirst({ where: { projectNameKey: key } })) || (await db.project.findUnique({ where: { nameKey: key } }));
  if (taken) return v.fail(values, { projectName: "A project already has this name" });

  await db.project.create({
    data: {
      nameKey: key, name: projectName, description: description || null, gitLink,
      startDate: new Date(startDate), lastDate: new Date(lastDate), invitedEmails: invites.emails,
    },
  });
  revalidatePath("/", "layout");
  redirect(`/project?name=${encodeURIComponent(key)}`);
}

/** Invites people to a running project, whether the PM or a member created it. */
export async function inviteMember(_: v.FormState, form: FormData): Promise<v.FormState> {
  await requirePm();
  const values = v.formValues(form);
  const invites = v.parseInvites(values.email ?? "");
  if (invites.error || !invites.emails.length) return v.fail(values, { email: invites.error ?? "Enter an email" });

  const key = values.key;
  let project = await db.project.findUnique({ where: { nameKey: key } });
  if (!project) {
    // a project a member created: keep its details from the entries
    const team = await db.projectEntry.findMany({ where: { projectNameKey: key, projectArchivedAt: null }, orderBy: { createdAt: "asc" } });
    if (!team.length) return v.fail(values, { email: "This project is not running" });
    project = await db.project.create({
      data: {
        nameKey: key, name: team[0].projectName, description: team.find((e) => e.description)?.description ?? null, gitLink: team[0].gitLink,
        startDate: new Date(Math.min(...team.map((e) => e.startDate.getTime()))),
        lastDate: new Date(Math.max(...team.map((e) => e.lastDate.getTime()))),
      },
    });
  }
  await db.project.update({ where: { nameKey: key }, data: { invitedEmails: [...new Set([...project.invitedEmails, ...invites.emails])] } });
  revalidatePath("/", "layout");
  return { message: "Invited. Use “Send by Gmail” to email them." };
}

export async function removeInvite(form: FormData) {
  await requirePm();
  const [key, email] = String(form.get("id")).split("\n");
  const project = await db.project.findUnique({ where: { nameKey: key } });
  if (!project) return;
  await db.project.update({ where: { nameKey: key }, data: { invitedEmails: project.invitedEmails.filter((e) => e !== email) } });
  revalidatePath("/", "layout");
}

/** Removes a project nobody has joined. */
export async function deleteEmptyProject(form: FormData) {
  await requirePm();
  const key = String(form.get("id"));
  if (await db.projectEntry.findFirst({ where: { projectNameKey: key } })) return;
  await db.projectLink.deleteMany({ where: { projectNameKey: key } });
  await db.joinRequest.deleteMany({ where: { projectNameKey: key } });
  await db.project.deleteMany({ where: { nameKey: key } });
  revalidatePath("/", "layout");
  redirect("/pm");
}
