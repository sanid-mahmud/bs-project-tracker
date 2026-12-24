"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import type { Filters } from "@/lib/pm";

type Option = [value: string, label: string];

/** Search and filters that apply by themselves: a choice at once, typing after a short pause. */
export function FilterBar({ base, params, roles, projects, placeholder = "Search name, BS ID or project" }: { base: string; params: Filters; roles: Option[]; projects: Option[]; placeholder?: string }) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [pending, startTransition] = useTransition();
  const [values, setValues] = useState({ q: params.q ?? "", role: params.role ?? "", project: params.project ?? "" });

  // follow the address (menu link, back button) unless the person is using the bar
  useEffect(() => {
    if (!form.current?.contains(document.activeElement))
      setValues({ q: params.q ?? "", role: params.role ?? "", project: params.project ?? "" });
  }, [params.q, params.role, params.project]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const apply = (next: typeof values) => {
    clearTimeout(timer.current);
    const query = new URLSearchParams(
      Object.entries({ ...next, sort: params.sort ?? "", dir: params.dir ?? "" }).filter(([, v]) => v),
    ).toString();
    startTransition(() => router.replace(query ? `${base}?${query}` : base, { scroll: false }));
  };

  const choose = (change: Partial<typeof values>) => {
    const next = { ...values, ...change };
    setValues(next);
    apply(next);
  };

  const type = (q: string) => {
    const next = { ...values, q };
    setValues(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => apply(next), 350);
  };

  return (
    <form ref={form} onSubmit={(e) => { e.preventDefault(); apply(values); }} aria-busy={pending} className={`card grid gap-2 rounded-xl p-2.5 [&>input]:rounded-lg [&>input]:py-1.5 [&>select]:rounded-lg [&>select]:py-1.5 [&>button]:rounded-lg [&>button]:py-1.5 ${roles.length ? "sm:grid-cols-[2fr_1fr_1fr_auto]" : "sm:grid-cols-[1fr_auto]"}`}>
      <input value={values.q} onChange={(e) => type(e.target.value)} placeholder={placeholder} aria-label="Search" />
      {roles.length > 0 && (
      <select value={values.role} onChange={(e) => choose({ role: e.target.value })} aria-label="Role">
        <option value="">All roles</option>
        {roles.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      )}
      {projects.length > 0 && (
      <select value={values.project} onChange={(e) => choose({ project: e.target.value })} aria-label="Project">
        <option value="">All projects</option>
        {projects.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      )}
      <button type="button" className="btn-light" onClick={() => choose({ q: "", role: "", project: "" })}>Clear</button>
    </form>
  );
}
