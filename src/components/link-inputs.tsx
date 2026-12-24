"use client";

import { useState } from "react";

/** Extra links typed inside a form: one box per press of "+ Add link". */
export function LinkInputs({ existing = [], values }: { existing?: string[]; values: Record<string, string> }) {
  const typed = Object.keys(values).filter((k) => /^link\d+$/.test(k)).map((k) => values[k]).filter(Boolean);
  const [count, setCount] = useState(typed.length);

  return (
    <div className="space-y-2">
      {existing.length > 0 && (
        <ul className="space-y-1 text-sm">
          {existing.map((url) => (
            <li key={url}><a href={url} target="_blank" rel="noopener noreferrer" className="break-all text-blue-700 hover:underline">{url}</a></li>
          ))}
        </ul>
      )}
      {Array.from({ length: count }, (_, i) => (
        <input key={i} name={`link${i}`} type="url" aria-label={`Extra link ${i + 1}`} placeholder="Paste a link (https://…)" defaultValue={typed[i] ?? ""} autoFocus={i >= typed.length} />
      ))}
      <button type="button" className="btn-light" onClick={() => setCount(count + 1)}>+ Add link</button>
    </div>
  );
}
