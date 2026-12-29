"use client";

import Link from "next/link";
import { useState, type InputHTMLAttributes } from "react";
import { looseKey, nameKey, type KnownName } from "@/lib/shared";

type Props = InputHTMLAttributes<HTMLInputElement> & { names: KnownName[]; pm?: boolean };

const words = (name: string) => nameKey(name).split(/[\s._-]+/).filter((w) => w.length > 2);

/** The name box of a new project: a taken name turns red at once, and similar ones are listed. */
export function NameInput({ names, pm, defaultValue, ...input }: Props) {
  const [value, setValue] = useState(String(defaultValue ?? ""));
  const typed = looseKey(value);
  const same = typed ? names.find((n) => looseKey(n.name) === typed) : undefined;
  const typedWords = words(value);
  const similar = typed.length < 2 ? [] : names
    .filter((n) => {
      const other = looseKey(n.name);
      return n !== same && (other.includes(typed) || (other.length > 2 && typed.includes(other)) || words(n.name).some((w) => typedWords.includes(w)));
    })
    .slice(0, 6);

  // one row per project: who it is, its state, and the one thing to do about it
  const row = (n: KnownName) => {
    const [href, action] = pm
      ? [`/project?name=${encodeURIComponent(n.key)}`, "Open"]
      : n.mine
        ? ["/projects", "View"]
        : [`/projects/new?join=1&name=${encodeURIComponent(n.name)}`, n.finished ? "Add in" : "Join"];
    const [state, tone] = n.mine
      ? ["In your projects", "bg-blue-500"]
      : n.finished
        ? ["Finished", "bg-slate-400"]
        : ["Running", "bg-emerald-500"];
    return (
      <li key={n.key} className="flex items-center gap-3 px-3 py-2.5 hover:bg-slate-50">
        <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-600">{n.name.slice(0, 2).toUpperCase()}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-slate-900">{n.name}</span>
          <span className="flex items-center gap-1.5 text-xs text-slate-500"><span aria-hidden className={`h-1.5 w-1.5 rounded-full ${tone}`} />{state}</span>
        </span>
        <Link href={href} aria-label={`${action} ${n.name}`} className="shrink-0 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:border-blue-300 hover:bg-blue-50">{action}</Link>
      </li>
    );
  };

  return (
    <>
      <input {...input} type="text" autoComplete="off" value={value} onChange={(e) => setValue(e.target.value)} aria-invalid={!!same || input["aria-invalid"]} />
      <div aria-live="polite">
        {same && (
          <div className="mt-2 overflow-hidden rounded-xl border border-red-200 bg-white shadow-sm">
            <p className="border-b border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700">
              <b className="break-words">“{same.name}”</b> already exists.{" "}
              {same.mine ? "You already added it." : same.finished ? "It is finished." : "Use a different name."}
            </p>
            <ul>{row(same)}</ul>
          </div>
        )}
        {similar.length > 0 && (
          <div className="mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <p className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600">
              Similar projects already here
              <span className="rounded-full bg-white px-2 py-0.5 text-slate-500 ring-1 ring-slate-200">{similar.length}</span>
            </p>
            <ul className="divide-y divide-slate-100">{similar.map(row)}</ul>
          </div>
        )}
      </div>
    </>
  );
}
