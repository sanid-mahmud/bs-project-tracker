import { z } from "zod";
import { DEPARTMENT_LABELS, EMAIL_DOMAIN, ROLE_LABELS, type DepartmentKey, type ProjectRoleKey } from "./shared";

export const fullName = z.string().trim().min(1, "Enter your full name").max(100, "Name is too long");
export const bsId = z.string().trim().toUpperCase().min(1, "Enter your BS ID").max(30, "BS ID is too long");
export const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Enter a valid email"))
  .refine((v) => v.endsWith(`@${EMAIL_DOMAIN}`), `Use your @${EMAIL_DOMAIN} email`);
// bcrypt only reads the first 72 bytes
const password = z
  .string()
  .min(8, "Use at least 8 characters")
  .refine((v) => new TextEncoder().encode(v).length <= 72, "Password is too long");

export const department = z.enum(Object.keys(DEPARTMENT_LABELS) as [DepartmentKey, ...DepartmentKey[]], "Choose your department");

export const signUpSchema = z
  .object({ fullName, bsId, email, department, password, confirmPassword: z.string() })
  .refine((v) => v.password === v.confirmPassword, { path: ["confirmPassword"], message: "Passwords do not match" });

/** A PM adding another PM, with a temporary password. */
export const newPmSchema = z.object({ fullName, bsId, email, password });

export const passwordResetSchema = z
  .object({ email, password, confirmPassword: z.string() })
  .refine((v) => v.password === v.confirmPassword, { path: ["confirmPassword"], message: "Passwords do not match" });

export const passwordChangeSchema = z
  .object({ currentPassword: z.string().min(1, "Enter your current password"), password, confirmPassword: z.string() })
  .refine((v) => v.password === v.confirmPassword, { path: ["confirmPassword"], message: "Passwords do not match" });

const date = (message: string) => z.iso.date(message);

export const projectSchema = z
  .object({
    projectName: z.string().trim().min(1, "Enter the project name").max(120, "Name is too long"),
    projectRole: z.enum(Object.keys(ROLE_LABELS) as [ProjectRoleKey, ...ProjectRoleKey[]], "Choose your role"),
    // only sent when "Other" is chosen
    roleText: z.string().trim().max(60, "Keep the role under 60 characters").default(""),
    startDate: date("Choose the start date"),
    lastDate: date("Choose the last date"),
    gitLink: z
      .string()
      .trim()
      .max(500, "Link is too long")
      // empty is fine: it can be added later
      .refine((v) => !v || (v.startsWith("https://") && !/\s/.test(v) && URL.canParse(v)), "Enter one link starting with https://"),
    note: z.string().trim().max(500, "Keep the note under 500 characters"),
    description: z.string().trim().max(1000, "Keep the description under 1000 characters"),
  })
  .refine((v) => v.startDate <= v.lastDate, { path: ["startDate"], message: "Start date cannot be after the last date" });

export type FormState = {
  errors?: Record<string, string>;
  values?: Record<string, string>;
  message?: string;
};

export function formValues(form: FormData) {
  return Object.fromEntries([...form.entries()].filter(([k]) => !k.startsWith("$")).map(([k, v]) => [k, String(v)]));
}

export function fieldErrors(error: z.ZodError) {
  const out: Record<string, string> = {};
  for (const issue of error.issues) out[String(issue.path[0])] ??= issue.message;
  return out;
}

/** Keep typed values after an error, but never send passwords back. */
export function fail(values: Record<string, string>, errors: Record<string, string>): FormState {
  const safe = Object.fromEntries(Object.entries(values).filter(([k]) => !/password/i.test(k)));
  return { errors, values: safe };
}

export const projectEditSchema = z.object({
  projectName: z.string().trim().min(1, "Enter the project name").max(120, "Name is too long"),
  description: z.string().trim().max(1000, "Keep the description under 1000 characters"),
});

export const linkSchema = z.object({
  url: z
    .string()
    .trim()
    .max(500, "Link is too long")
    .refine((v) => v.startsWith("https://") && !/\s/.test(v) && URL.canParse(v), "Paste a link starting with https://"),
  label: z.string().trim().max(60, "Keep the name under 60 characters"),
});

export const newProjectSchema = z
  .object({
    projectName: projectSchema.shape.projectName,
    description: projectSchema.shape.description,
    startDate: projectSchema.shape.startDate,
    lastDate: projectSchema.shape.lastDate,
    gitLink: projectSchema.shape.gitLink,
  })
  .refine((v) => v.startDate <= v.lastDate, { path: ["startDate"], message: "Start date cannot be after the last date" });

/** "a@x.com, b@x.com" → the addresses, or what is wrong with them. */
export function parseInvites(text: string): { emails: string[]; error?: string } {
  const emails = new Set<string>();
  for (const part of text.split(/[\s,;]+/).filter(Boolean)) {
    const parsed = email.safeParse(part);
    if (!parsed.success) return { emails: [], error: `${part}: ${parsed.error.issues[0].message}` };
    emails.add(parsed.data);
  }
  return { emails: [...emails] };
}
