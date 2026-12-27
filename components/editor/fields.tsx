"use client";

import { useEffect, useState } from "react";

/** A number box that applies when you press Enter or leave it, not on every keystroke. */
export function NumberField({ label, value, min, max, onChange }: {
  label: string; value: number; min?: number; max?: number; onChange: (value: number) => void;
}) {
  const shown = String(Math.round(value));
  const [draft, setDraft] = useState(shown);
  useEffect(() => setDraft(shown), [shown]);

  function apply() {
    const number = Number(draft);
    if (draft.trim() === "" || !Number.isFinite(number)) return setDraft(shown);
    const next = Math.max(min ?? -Infinity, Math.min(max ?? Infinity, number));
    setDraft(String(next));
    if (draft !== shown) onChange(next);
  }
  return (
    <label className="number-field">
      <span>{label}</span>
      <input type="number" value={draft} min={min} max={max} onChange={(e) => setDraft(e.target.value)} onBlur={apply}
        onKeyDown={(e) => e.key === "Enter" && apply()} />
    </label>
  );
}

const SWATCHES = [
  ["White", "#ffffff"], ["Mist", "#dfe9fd"], ["Bubblegum", "#ffa9cb"], ["Butter", "#ffdf6b"], ["Mint", "#bfe0c4"],
  ["Sky", "#b4cdf6"], ["Blue", "#2456d6"], ["Cherry", "#c4122f"], ["Cocoa", "#493024"], ["Charcoal", "#292520"],
] as const;

export function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (color: string) => void }) {
  return (
    <fieldset className="color-field">
      <legend>{label}</legend>
      {SWATCHES.map(([name, color]) => (
        <button key={color} type="button" aria-label={name} title={name} aria-pressed={value === color} style={{ background: color }} onClick={() => onChange(color)} />
      ))}
      <input type="color" aria-label={`Custom ${label.toLowerCase()}`} title="Choose any colour" value={value || "#ffffff"} onChange={(e) => onChange(e.target.value)} />
    </fieldset>
  );
}
