"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/guard";
import { departmentOf } from "@/lib/department";
import { addMember, projectToJoin } from "@/lib/join";
import { projectNames } from "@/lib/names";
import { endedByDate, looseKey, nameKey, ROLE_LABELS, today } from "@/lib/shared";
import * as v from "@/lib/validation";

// Every query below is limited to the logged-in user's own rows.

export async function saveProject(_: v.FormState, form: FormData): Promise<v.FormState> {
  const user = await requireUser();
  const values = v.formValues(form);
  const parsed = v.projectSchema.safeParse(values);
  if (!parsed.success) return v.fail(values, v.fieldErrors(parsed.error));

  const links = Object.keys(values).filter((k) => /^link\d+$/.test(k)).map((k) => values[k].trim()).filter(Boolean);
  for (const url of links) {
    const checked = v.linkSchema.shape.url.safeParse(url);
    if (!checked.success) return v.fail(values, { links: `${url}: ${checked.error.issues[0].message}` });
  }

  const id = values.id || undefined;
  const { startDate, lastDate, note, description, roleText: typedRole, ...rest } = parsed.data;
  const projectNameKey = nameKey(rest.projectName);
  const own = id ? await db.projectEntry.findFirst({ where: { id, userId: user.id } }) : null;
  if (id && !own) return v.fail(values, { projectName: "This project cannot be edited" });
  const finished = !!own?.completedAt;
  if (finished && own.projectNameKey !== projectNameKey) return v.fail(values, { projectName: "The name of a finished project cannot be changed" });
  if (!finished && (await db.projectEntry.findFirst({ where: { projectNameKey, projectArchivedAt: { not: null } } })))
    return v.fail(values, { projectName: "This project is finished. Use “Add in a project” to add it to your history." });
  const taken = async () =>
    (await db.projectEntry.findFirst({ where: { projectNameKey, userId: { not: user.id }, user: { archivedAt: null } } })) ||
    (await db.project.findUnique({ where: { nameKey: projectNameKey } }));
  const duplicate = await db.projectEntry.findFirst({
    where: { userId: user.id, projectNameKey, NOT: id ? { id } : undefined },
  });
  const duplicateError = {
    projectName: duplicate?.completedAt
      ? "This project is in your Finished Projects. Ask the PM to make it active again."
      : "You already added this project",
  };
  if (duplicate) return v.fail(values, duplicateError);
  // someone else's project can only be joined through "Add in a project", which asks the PM
  if (own?.projectNameKey !== projectNameKey) {
    // the same name written with other spaces or dashes counts too
    const twin = (await projectNames(user.id)).find((p) => p.key !== own?.projectNameKey && looseKey(p.name) === looseKey(rest.projectName));
    if (twin?.mine && twin.key !== projectNameKey) return v.fail(values, { projectName: `You already added this project as “${twin.name}”` });
    if ((twin && twin.key !== projectNameKey) || (await taken()))
      return v.fail(values, { projectName: "This project already exists. Use “Add in a project” to join it." });
  }

  // their own department, fixed at signup; only the PM changes it
  const department = (await departmentOf(user.id)) ?? "OTHER";
  const data = { ...rest, department, roleText: rest.projectRole === "OTHER" ? typedRole || null : null, projectNameKey, note: note || null, description: description || null, startDate: new Date(startDate), lastDate: new Date(lastDate) };
  try {
    if (id) {
      // a wrong date can be corrected: what ended because the date passed runs again once it is today or later
      const revive = !!own && endedByDate(own) && lastDate >= today();
      await db.projectEntry.update({ where: { id }, data: revive ? { ...data, completedAt: null, projectArchivedAt: null } : data });
      if (revive && own.projectArchivedAt) {
        // teammates who ended on that same date come back with it
        await db.projectEntry.updateMany({ where: { projectNameKey, projectArchivedAt: own.projectArchivedAt, lastDate: own.lastDate }, data: { completedAt: null, lastDate: data.lastDate } });
        await db.projectEntry.updateMany({ where: { projectNameKey }, data: { projectArchivedAt: null } });
      }
    } else {
      await db.projectEntry.create({ data: { ...data, userId: user.id } });
      // tell the PM; nothing to accept
      const news = { projectName: data.projectName, projectRole: data.projectRole, roleText: data.roleText, status: "CREATED" as const, seenByPm: false };
      await db.joinRequest.upsert({
        where: { userId_projectNameKey: { userId: user.id, projectNameKey } },
        create: { ...news, userId: user.id, projectNameKey },
        update: news,
      });
    }
  } catch {
    return v.fail(values, duplicateError);
  }
  // extra links belong to the project, so the whole team sees them on its page
  if (links.length) await db.projectLink.createMany({ data: links.map((url) => ({ projectNameKey, url })), skipDuplicates: true });
  revalidatePath("/", "layout");
  redirect(id ? (finished && !(endedByDate(own!) && lastDate >= today()) ? "/history" : "/my-projects") : "/projects");
}

// "Back-end", "backend" and "BACKEND" all mean the same role
const plain = (text: string) => text.toLowerCase().replace(/[^a-z]/g, "");

export async function joinProject(_: v.FormState, form: FormData): Promise<v.FormState> {
  const user = await requireUser();
  const values = v.formValues(form);
  const projectNameKey = nameKey(values.projectName ?? "");
  const typed = (values.role ?? "").trim();
  const role = Object.entries(ROLE_LABELS).find(([, label]) => plain(label) === plain(typed))?.[0] as keyof typeof ROLE_LABELS | undefined;

  const source = await projectToJoin(projectNameKey);
  const errors: Record<string, string> = {};
  if (!source) errors.projectName = "No project has this name. Pick one of the suggestions.";
  if (!typed) errors.role = "Write which part you will work on";
  else if (typed.length > 40) errors.role = "Keep it under 40 characters";
  const work = (values.work ?? "").trim();
  if (work.length > 500) errors.work = "Keep it under 500 characters";
  if (!source || Object.keys(errors).length) return v.fail(values, errors);
  if (await db.projectEntry.findFirst({ where: { userId: user.id, projectNameKey } }))
    return v.fail(values, { projectName: "You already added this project" });

  // an invitation is the PM's yes; anyone else waits for it
  const invited = source.invited.includes(user.email);
  const request = {
    projectName: source.name,
    projectRole: role ?? ("OTHER" as const),
    roleText: role ? null : typed,
    work: work || null,
    status: invited ? ("JOINED" as const) : ("PENDING" as const),
    seenByPm: false,
    seenByUser: false,
  };
  try {
    if (invited) await addMember(user.id, projectNameKey, request.projectRole, request.roleText, request.work);
    await db.joinRequest.upsert({
      where: { userId_projectNameKey: { userId: user.id, projectNameKey } },
      create: { ...request, userId: user.id, projectNameKey },
      update: request,
    });
  } catch {
    return v.fail(values, { projectName: "You already added this project" });
  }
  revalidatePath("/", "layout");
  redirect(invited && source.over ? "/history" : "/projects");
}

const ownEntry = async (form: FormData) => ({ id: String(form.get("id")), userId: (await requireUser()).id });

export async function completeProject(form: FormData) {
  await db.projectEntry.updateMany({ where: await ownEntry(form), data: { completedAt: new Date() } });
  revalidatePath("/", "layout");
}

export async function deleteProject(form: FormData) {
  // the history of an archived project is kept
  await db.projectEntry.deleteMany({ where: { ...(await ownEntry(form)), projectArchivedAt: null } });
  revalidatePath("/", "layout");
}
