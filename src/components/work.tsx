export function RoleBox({ role }: { role: string }) {
  return <span className="inline-block rounded-md border border-blue-200 bg-blue-50 px-3 py-1 font-semibold whitespace-nowrap text-blue-800">{role}</span>;
}

/** What this person did on the project, in their own words. */
export function WorkBox({ text }: { text: string | null }) {
  if (!text) return <span className="text-slate-400">Not written yet</span>;
  return <div className="mx-auto max-w-xs min-w-48 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-left break-words whitespace-pre-wrap">{text}</div>;
}
