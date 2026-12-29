"use client";

import { useState } from "react";
import { MemberCard, type Member } from "./member-card";

const EMPTY = { q: "", project: "", role: "", status: "" };
const unique = (values: string[]) => [...new Set(values)].sort((a, b) => a.localeCompare(b));

/** The member boxes with search and filters. Everyone is already on the page, so it narrows while you type. */
export function MemberList({ members }: { members: Member[] }) {
  const [f, setF] = useState(EMPTY);
  const set = (change: Partial<typeof EMPTY>) => setF((old) => ({ ...old, ...change }));
  const all = members.flatMap((m) => m.projects);
  const q = f.q.trim().toLowerCase();

  const found = members.filter((m) => {
    if (q && ![m.name, m.bsId, m.email, ...m.projects.map((p) => p.name)].some((s) => s.toLowerCase().includes(q))) return false;
    // project and role have to be true of the same entry
    if ((f.project || f.role) && !m.projects.some((p) => (!f.project || p.name === f.project) && (!f.role || p.role === f.role))) return false;
    if (f.status) return m.projects.some((p) => !p.finished) === (f.status === "busy");
    return true;
  });
  const filtering = Boolean(q || f.project || f.role || f.status);

  return (
    <>
      <div className="card grid gap-2 rounded-xl p-2.5 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto] [&>*]:rounded-lg [&>*]:py-1.5">
        <input value={f.q} onChange={(e) => set({ q: e.target.value })} placeholder="Search name, BS ID, email or project" aria-label="Search" />
        <select value={f.project} onChange={(e) => set({ project: e.target.value })} aria-label="Project">
          <option value="">All projects</option>
          {unique(all.map((p) => p.name)).map((n) => <option key={n}>{n}</option>)}
        </select>
        <select value={f.role} onChange={(e) => set({ role: e.target.value })} aria-label="Role">
          <option value="">All roles</option>
          {unique(all.map((p) => p.role)).map((r) => <option key={r}>{r}</option>)}
        </select>
        <select value={f.status} onChange={(e) => set({ status: e.target.value })} aria-label="Status">
          <option value="">Everyone</option>
          <option value="busy">Has a running project</option>
          <option value="free">No running project</option>
        </select>
        <button type="button" className="btn-light" onClick={() => setF(EMPTY)}>Clear</button>
      </div>
      {filtering && <p className="text-sm text-slate-500">Showing {found.length} of {members.length} members</p>}
      {found.map((m) => <MemberCard key={m.id} member={m} />)}
      {!found.length && <p className="card text-sm text-slate-500">{members.length ? "No member matches." : "No users yet."}</p>}
    </>
  );
}
