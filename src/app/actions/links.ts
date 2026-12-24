"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireLogin } from "@/lib/guard";
import * as v from "@/lib/validation";

/** The PM may change any project's links; a User only those of a project they are on now. */
async function canChange(projectNameKey: string) {
  const user = await requireLogin();
  if (user.role === "PM") return Boolean(await db.projectEntry.findFirst({ where: { projectNameKey }, select: { id: true } }));
  return Boolean(await db.projectEntry.findFirst({ where: { projectNameKey, userId: user.id, completedAt: null }, select: { id: true } }));
}

export async function addLink(_: v.FormState, form: FormData): Promise<v.FormState> {
  const values = v.formValues(form);
  if (!(await canChange(values.key))) return v.fail(values, { url: "You cannot add links to this project" });
  const parsed = v.linkSchema.safeParse(values);
  if (!parsed.success) return v.fail(values, v.fieldErrors(parsed.error));
  const { url, label } = parsed.data;
  if (await db.projectLink.findFirst({ where: { projectNameKey: values.key, url } }))
    return v.fail(values, { url: "This link is already added" });
  await db.projectLink.create({ data: { projectNameKey: values.key, url, label: label || null } });
  revalidatePath("/", "layout");
  return { message: "Link added. You can add another." };
}

export async function removeLink(form: FormData) {
  const link = await db.projectLink.findUnique({ where: { id: String(form.get("id")) } });
  if (!link || !(await canChange(link.projectNameKey))) return;
  await db.projectLink.delete({ where: { id: link.id } });
  revalidatePath("/", "layout");
}
