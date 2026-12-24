"use client";

import Link from "next/link";
import { useState } from "react";

export type ProjectRow = { key: string; name: string; initials: string; color: string; end: string; label: string; urgent: boolean; team: number; members?: string };

const FIRST = 6;

/** Many projects as one line each: the nearest last date first, the rest behind "Show all". */
export function ProjectRows({ rows }: { rows: ProjectRow[] }) {
  const [all, setAll] = useState(false);
  const shown = all ? rows : rows.slice(0, FIRST);

  return (
    <div className="space-y-2">
      {shown.map((p) => (
        <Link key={p.key} href={`/project?name=${encodeURIComponent(p.key)}`} className="card flex flex-wrap items-center gap-x-4 gap-y-1 !py-3 transition hover:border-blue-300">
          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border text-sm font-semibold ${p.color}`}>{p.initials}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-bold">{p.name}</span>
            {p.members && <span className="block truncate text-xs text-slate-500">{p.members}</span>}
          </span>
          <span className="whitespace-nowrap text-xs text-slate-500">Team ({p.team}) · End {p.end}</span>
          <span className={`w-28 whitespace-nowrap text-right text-xs font-semibold ${p.urgent ? "text-rose-600" : "text-slate-500"}`}>{p.label}</span>
        </Link>
      ))}
      {rows.length > FIRST && (
        <button type="button" className="btn-light w-full" onClick={() => setAll(!all)}>{all ? "Show less" : `Show all (${rows.length})`}</button>
      )}
    </div>
  );
}
