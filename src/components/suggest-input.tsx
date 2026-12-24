"use client";

import { useState, type InputHTMLAttributes } from "react";

/** Plain text, or a person: their email is what gets typed into the box. */
export type Suggestion = string | { value: string; name: string };

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "multiple"> & { suggestions: Suggestion[]; multiple?: boolean };

/** A text box with matches listed under it while typing, like the "To" box in mail. */
export function SuggestInput({ suggestions, multiple, defaultValue, id, ...input }: Props) {
  const [value, setValue] = useState(String(defaultValue ?? ""));
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  // with several addresses, only the one being typed is matched
  const parts = multiple ? value.split(",") : [value];
  const typed = parts[parts.length - 1].trim().toLowerCase();
  const chosen = parts.slice(0, -1).map((p) => p.trim()).filter(Boolean);
  const matches = typed
    ? suggestions
        .map((s) => (typeof s === "string" ? { value: s, name: "" } : s))
        .filter((s) => !chosen.includes(s.value) && `${s.name}\n${s.value}`.toLowerCase().includes(typed))
        .slice(0, 6)
    : [];
  const shown = open && matches.length > 0;

  const pick = (picked: string) => {
    setValue(multiple ? `${[...chosen, picked].join(", ")}, ` : picked);
    setOpen(false);
  };

  const marked = (text: string) => {
    const from = text.toLowerCase().indexOf(typed);
    if (from < 0) return text;
    return (
      <>
        {text.slice(0, from)}
        <b>{text.slice(from, from + typed.length)}</b>
        {text.slice(from + typed.length)}
      </>
    );
  };

  return (
    <div className="relative">
      <input
        {...input}
        id={id}
        type="text"
        value={value}
        autoComplete="off"
        role="combobox"
        aria-expanded={shown}
        aria-controls={`${id}-list`}
        aria-activedescendant={shown ? `${id}-${at}` : undefined}
        onChange={(e) => {
          setValue(e.target.value);
          setOpen(true);
          setAt(0);
        }}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (!shown) return;
          if (e.key === "ArrowDown" || e.key === "ArrowUp") setAt((at + (e.key === "ArrowDown" ? 1 : matches.length - 1)) % matches.length);
          else if (e.key === "Enter") pick(matches[at].value);
          else if (e.key === "Escape") setOpen(false);
          else return;
          e.preventDefault();
        }}
      />
      {shown && (
        <ul id={`${id}-list`} role="listbox" className="absolute inset-x-0 top-full z-10 mt-1 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
          {matches.map((m, i) => (
            <li
              key={m.value}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === at}
              // keep the focus in the box, so the click is not lost when it closes the list
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setAt(i)}
              onClick={() => pick(m.value)}
              className={`flex cursor-pointer items-center gap-3 px-3 py-2 text-sm ${i === at ? "bg-slate-100" : ""}`}
            >
              <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-800">{(m.name || m.value).slice(0, 2).toUpperCase()}</span>
              <span className="min-w-0">
                <span className="block truncate">{marked(m.name || m.value)}</span>
                {m.name && <span className="block truncate text-xs text-slate-500">{marked(m.value)}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
