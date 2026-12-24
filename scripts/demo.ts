// Demo data: `npx tsx --env-file=.env scripts/demo.ts add` or `... remove`
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import type { Department, ProjectRole } from "../src/generated/prisma/client";
import { db } from "../src/lib/db";

const LINK = "https://example.com/demo/";
const PEOPLE = [
  { fullName: "Demo Rahim", bsId: "DEMO1", email: "demo.rahim@brainstation-23.com" },
  { fullName: "Demo Karima", bsId: "DEMO2", email: "demo.karima@brainstation-23.com" },
];

async function remove() {
  await db.projectLink.deleteMany({ where: { projectNameKey: { in: ["demo e-commerce", "demo training portal", "demo hr management"] } } });
  await db.projectEntry.deleteMany({ where: { gitLink: { startsWith: LINK } } });
  await db.user.deleteMany({ where: { email: { in: PEOPLE.map((p) => p.email) }, bsId: { in: PEOPLE.map((p) => p.bsId) } } });
}

async function add() {
  await remove();
  // the real Users join the demo projects too, so the cards show on their Dashboard
  const real = await db.user.findMany({ where: { role: "USER", archivedAt: null } });
  const passwordHash = await bcrypt.hash(randomBytes(24).toString("base64url"), 12); // demo people cannot log in
  const [rahim, karima] = await Promise.all(PEOPLE.map((p) => db.user.create({ data: { ...p, passwordHash } })));

  const projects = [
    { name: "Demo E-commerce", about: "Demo online shop: product list, cart and order tracking.", start: "2026-11-01", last: "2027-02-15", team: [[rahim.id, "FRONTEND", "SBU"], [karima.id, "TESTING", "TRAINEE"]] },
    { name: "Demo Training Portal", about: "Demo portal where trainees see their courses and progress.", start: "2026-12-01", last: "2026-12-27", team: [[karima.id, "UI_UX", "LND"]] },
    { name: "Demo HR Management", about: "Demo HR system: leave requests and employee records.", start: "2026-10-15", last: "2027-03-31", team: [[rahim.id, "FULL_STACK", "SBU"]] },
  ] as const;

  for (const p of projects) {
    const team = [...p.team, ...real.map((u) => [u.id, "BACKEND", "SBU"] as const)];
    for (const [userId, projectRole, department] of team) {
      await db.projectEntry.create({
        data: {
          userId, projectName: p.name, projectNameKey: p.name.toLowerCase(),
          projectRole: projectRole as ProjectRole, department: department as Department,
          startDate: new Date(p.start), lastDate: new Date(p.last),
          gitLink: LINK + p.name.toLowerCase().replaceAll(" ", "-"), note: "Demo data", description: p.about,
        },
      });
    }
  }
}

await (process.argv[2] === "remove" ? remove() : add());
console.log("Users:", await db.user.count({ where: { role: "USER" } }), "Entries:", await db.projectEntry.count());
await db.$disconnect();
