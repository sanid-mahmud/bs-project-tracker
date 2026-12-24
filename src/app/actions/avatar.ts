"use server";

import { db } from "@/lib/db";
import { requireLogin } from "@/lib/guard";

const PREFIX = "data:image/jpeg;base64,";
const MAX_BYTES = 200_000;

/** Saves the small JPEG the browser made. Everyone changes only their own. */
export async function savePhoto(dataUrl: string): Promise<{ error?: string }> {
  const user = await requireLogin();
  if (typeof dataUrl !== "string" || !dataUrl.startsWith(PREFIX) || dataUrl.length > MAX_BYTES * 1.4) return { error: "This picture could not be used" };
  const data = Buffer.from(dataUrl.slice(PREFIX.length), "base64");
  if (data.length > MAX_BYTES || data[0] !== 0xff || data[1] !== 0xd8 || data[2] !== 0xff) return { error: "This picture could not be used" };
  await db.avatar.upsert({ where: { userId: user.id }, create: { userId: user.id, data }, update: { data } });
  return {};
}

export async function removePhoto() {
  const user = await requireLogin();
  await db.avatar.deleteMany({ where: { userId: user.id } });
}
