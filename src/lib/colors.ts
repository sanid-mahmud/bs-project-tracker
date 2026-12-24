import { cache } from "react";
import { db } from "./db";

// no red or yellow here: those mark projects that are late or ending soon
const PALETTE = [
  { soft: "border-blue-200 bg-blue-50 text-blue-700", edge: "border-t-blue-300" },
  { soft: "border-violet-200 bg-violet-50 text-violet-700", edge: "border-t-violet-300" },
  { soft: "border-emerald-200 bg-emerald-50 text-emerald-700", edge: "border-t-emerald-300" },
  { soft: "border-pink-200 bg-pink-50 text-pink-700", edge: "border-t-pink-300" },
  { soft: "border-cyan-200 bg-cyan-50 text-cyan-700", edge: "border-t-cyan-300" },
  { soft: "border-indigo-200 bg-indigo-50 text-indigo-700", edge: "border-t-indigo-300" },
  { soft: "border-teal-200 bg-teal-50 text-teal-700", edge: "border-t-teal-300" },
  { soft: "border-fuchsia-200 bg-fuchsia-50 text-fuchsia-700", edge: "border-t-fuchsia-300" },
  { soft: "border-slate-300 bg-slate-100 text-slate-700", edge: "border-t-slate-300" },
];

/** The same colour for a project on every page. Projects take colours in the order they were first added. */
export const projectColors = cache(async () => {
  const first = await db.projectEntry.findMany({ distinct: ["projectNameKey"], orderBy: { createdAt: "asc" }, select: { projectNameKey: true } });
  const index = new Map(first.map((e, i) => [e.projectNameKey, i]));
  return (key: string) => PALETTE[(index.get(key) ?? 0) % PALETTE.length];
});
