"use server";

import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { signIn, signOut } from "@/auth";
import { db } from "@/lib/db";
import { requireLogin, requireUser } from "@/lib/guard";
import * as v from "@/lib/validation";

export async function login(_: v.FormState, form: FormData): Promise<v.FormState> {
  const values = v.formValues(form);
  try {
    await signIn("credentials", { email: values.email, password: values.password, redirectTo: "/" });
  } catch (error) {
    if (error instanceof AuthError) return v.fail(values, { password: "Wrong email or password" });
    throw error; // the redirect after a successful login
  }
  return {};
}

export async function logout() {
  await signOut({ redirectTo: "/login" });
}

export async function signUp(_: v.FormState, form: FormData): Promise<v.FormState> {
  const values = v.formValues(form);
  const parsed = v.signUpSchema.safeParse(values);
  if (!parsed.success) return v.fail(values, v.fieldErrors(parsed.error));
  const { fullName, bsId, email, department, password } = parsed.data;

  const taken = await db.user.findMany({ where: { OR: [{ bsId }, { email }] }, select: { bsId: true, email: true } });
  const errors: Record<string, string> = {};
  if (taken.some((u) => u.bsId === bsId)) errors.bsId = "This BS ID is already used";
  if (taken.some((u) => u.email === email)) errors.email = "This email already has an account";
  if (taken.length) return v.fail(values, errors);

  try {
    // role is never taken from the form: every new account is a User
    await db.user.create({ data: { fullName, bsId, email, department, passwordHash: await bcrypt.hash(password, 12) } });
  } catch {
    return v.fail(values, { email: "This BS ID or email is already used" });
  }
  redirect("/login?created=1");
}

export async function changePassword(_: v.FormState, form: FormData): Promise<v.FormState> {
  const user = await requireLogin();
  const parsed = v.passwordChangeSchema.safeParse(v.formValues(form));
  if (!parsed.success) return { errors: v.fieldErrors(parsed.error) };
  if (!(await bcrypt.compare(parsed.data.currentPassword, user.passwordHash)))
    return { errors: { currentPassword: "Current password is wrong" } };
  await db.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(parsed.data.password, 12) } });
  await signOut({ redirectTo: "/login?changed=1" });
  return {};
}

export async function changeName(_: v.FormState, form: FormData): Promise<v.FormState> {
  const user = await requireUser();
  const values = v.formValues(form);
  const parsed = v.fullName.safeParse(values.fullName);
  if (!parsed.success) return v.fail(values, { fullName: parsed.error.issues[0].message });
  await db.user.update({ where: { id: user.id }, data: { fullName: parsed.data } });
  revalidatePath("/", "layout");
  return { values: { fullName: parsed.data }, message: "Name saved." };
}
