"use client";

import { useActionState, useState } from "react";
import type { FormState } from "@/lib/validation";
import type { KnownName } from "@/lib/shared";
import { LinkInputs } from "./link-inputs";
import { NameInput } from "./name-input";
import { SuggestInput, type Suggestion } from "./suggest-input";

export type Field = {
  name: string;
  label: string;
  type?: string;
  options?: [string, string][];
  /** Shows a text box with this name when "Other" is chosen. */
  other?: string;
  suggestions?: Suggestion[];
  multiple?: boolean;
  existing?: string[];
  autoComplete?: string;
  /** For the name of a new project: the names already in use. */
  taken?: { names: KnownName[]; pm?: boolean };
};

export function ActionForm({ action, fields, submit, initial = {}, hidden = {} }: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  fields: Field[];
  submit: string;
  initial?: Record<string, string>;
  hidden?: Record<string, string>;
}) {
  const [state, run, pending] = useActionState(action, {});
  const values = state.values ?? initial;

  return (
    <form action={run} className="space-y-3" noValidate>
      {Object.entries(hidden).map(([k, val]) => <input key={k} type="hidden" name={k} value={val} />)}
      {fields.map((f) => {
        const id = `${hidden.id ?? ""}${f.name}`;
        const error = state.errors?.[f.name];
        const common = { id, name: f.name, defaultValue: values[f.name] ?? "", "aria-invalid": !!error };
        return (
          <div key={f.name}>
            <label htmlFor={id}>{f.label}</label>
            {f.type === "links" ? (
              <LinkInputs existing={f.existing} values={values} />
            ) : f.options ? (
              <Select key={common.defaultValue} {...common} options={f.options} other={f.other} otherValue={f.other ? values[f.other] : undefined} />
            ) : f.type === "textarea" ? (
              <textarea {...common} rows={3} />
            ) : f.taken ? (
              <NameInput {...common} {...f.taken} />
            ) : f.suggestions ? (
              <SuggestInput {...common} suggestions={f.suggestions} multiple={f.multiple} />
            ) : (
              <input {...common} type={f.type ?? "text"} autoComplete={f.autoComplete} />
            )}
            {error && <p className="mt-1 text-sm text-red-700">{error}</p>}
          </div>
        );
      })}
      {state.message && <p className="text-sm text-green-700">{state.message}</p>}
      <button className="btn w-full sm:w-auto" disabled={pending}>{pending ? "Please wait…" : submit}</button>
    </form>
  );
}

function Select({ options, other, otherValue, ...select }: {
  id: string; name: string; defaultValue: string; "aria-invalid": boolean;
  options: [string, string][]; other?: string; otherValue?: string;
}) {
  const [chosen, setChosen] = useState(select.defaultValue);
  return (
    <>
      <select {...select} onChange={(e) => setChosen(e.target.value)}>
        <option value="">Choose…</option>
        {options.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
      {other && chosen === "OTHER" && (
        <input name={other} type="text" className="mt-2" defaultValue={otherValue ?? ""} maxLength={60} autoComplete="off" aria-label="Write your role" placeholder="Write your role, e.g. FDE, DevOps" />
      )}
    </>
  );
}

/** A button that asks "Are you sure?" on the page before it runs the action. */
export function ConfirmButton({ action, id, label, question, className = "btn-danger" }: {
  action: (form: FormData) => Promise<void>;
  id: string;
  label: string;
  question: string;
  className?: string;
}) {
  const [asking, setAsking] = useState(false);
  if (!asking) return <button type="button" className={className} onClick={() => setAsking(true)}>{label}</button>;
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <span className="text-sm">{question}</span>
      <button className="btn-danger">Yes</button>
      <button type="button" className="btn-light" onClick={() => setAsking(false)}>No</button>
    </form>
  );
}
