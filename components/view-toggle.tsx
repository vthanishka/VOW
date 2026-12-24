"use client";

import { LayoutGrid, List } from "lucide-react";
import { isOneOf, useRemembered } from "@/lib/remember";

export type View = "grid" | "list";
export const useView = (key: string) => useRemembered<View>(key, "grid", isOneOf("grid", "list"));

export function ViewToggle({ view, onChange }: { view: View; onChange: (view: View) => void }) {
  return (
    <span className="view-toggle" role="group" aria-label="View as">
      <button type="button" aria-label="Grid" title="Grid" aria-pressed={view === "grid"} onClick={() => onChange("grid")}><LayoutGrid size={16} aria-hidden /></button>
      <button type="button" aria-label="List" title="List" aria-pressed={view === "list"} onClick={() => onChange("list")}><List size={16} aria-hidden /></button>
    </span>
  );
}
