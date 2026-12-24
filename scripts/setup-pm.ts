// Creates the first PM account from PM_EMAIL and PM_PASSWORD, or updates it (also used if the password is forgotten).
import bcrypt from "bcryptjs";
import { db } from "../src/lib/db";

const email = process.env.PM_EMAIL?.trim().toLowerCase();
const password = process.env.PM_PASSWORD;
if (!email || !password || password.length < 8) {
  console.error("Set PM_EMAIL and PM_PASSWORD (8+ characters) in .env");
  process.exit(1);
}

const passwordHash = await bcrypt.hash(password, 12);
// the PM with this email, or else the first PM (to change their email)
const clash = await db.user.findUnique({ where: { email } });
const pm = clash?.role === "PM" ? clash : await db.user.findFirst({ where: { role: "PM" }, orderBy: { createdAt: "asc" } });
if (clash && clash.role !== "PM") {
  console.error("PM_EMAIL already belongs to a User account. Use another email.");
  process.exit(1);
}

if (pm) await db.user.update({ where: { id: pm.id }, data: { email, passwordHash } });
else await db.user.create({ data: { fullName: "Project Manager", bsId: "PM", email, passwordHash, role: "PM" } });

console.log(pm ? "PM account updated." : "PM account created.");
await db.$disconnect();
