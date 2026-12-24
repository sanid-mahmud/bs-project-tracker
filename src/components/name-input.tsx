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

  const link = (n: KnownName) => {
    const [href, text] = pm
      ? [`/project?name=${encodeURIComponent(n.key)}`, "Open"]
      : n.mine
        ? ["/projects", "In your projects"]
        : n.finished
          ? [null, "Finished"]
          : [`/projects/new?join=1&name=${encodeURIComponent(n.name)}`, "Join it"];
    return href ? <Link href={href} className="shrink-0 font-semibold text-blue-700 underline">{text}</Link> : <span className="shrink-0 text-slate-500">{text}</span>;
  };

  return (
    <>
      <input {...input} type="text" autoComplete="off" value={value} onChange={(e) => setValue(e.target.value)} aria-invalid={!!same || input["aria-invalid"]} />
      <div aria-live="polite">
        {same && (
          <div className="mt-1 flex items-center justify-between gap-3 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">
            <span className="min-w-0">
              <b className="break-words">“{same.name}”</b> already exists.{" "}
              {same.mine ? "You already added it." : same.finished ? (pm ? "It is finished." : "It is finished. Ask the PM to reopen it.") : "Use a different name."}
            </span>
            {link(same)}
          </div>
        )}
        {similar.length > 0 && (
          <div className="mt-1 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm">
            <p className="font-semibold text-amber-800">Similar projects already here</p>
            <ul>
              {similar.map((n) => (
                <li key={n.key} className="flex items-center justify-between gap-3 py-1">
                  <span className="min-w-0 break-words">{n.name}</span>
                  {link(n)}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </>
  );
}
