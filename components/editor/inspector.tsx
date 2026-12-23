"use client";

import { AlignCenter, AlignLeft, AlignRight, Italic } from "lucide-react";
import { ColorField, NumberField } from "@/components/editor/fields";
import type { BoardElement } from "@/lib/types";

/** Settings for whatever is selected. A `step` name groups rapid changes into one undo. */
export function Inspector({ selected, change }: {
  selected: BoardElement[];
  change: (change: (e: BoardElement) => BoardElement, step?: string) => void;
}) {
  const first = selected[0];
  const only = selected.length === 1 ? first : null;
  const coloured = selected.find((e) => e.type !== "image");

  return (
    <div className="inspector">
      {(only?.type === "text" || only?.type === "note") && (
        <label>Words
          <textarea rows={3} value={only.text} onChange={(event) => {
            const text = event.target.value;
            change((e) => (e.type === "text" || e.type === "note" ? { ...e, text } : e), "words");
          }} />
        </label>
      )}
      {only?.type === "text" && (
        <>
          <div className="button-row">
            <select aria-label="Font" value={only.font} onChange={(event) => {
              const font = event.target.value === "serif" ? "serif" : "sans";
              change((e) => (e.type === "text" ? { ...e, font } : e));
            }}>
              <option value="serif">Elegant</option>
              <option value="sans">Simple</option>
            </select>
            <button type="button" className="icon-button" aria-label="Italic" title="Italic" aria-pressed={only.italic}
              onClick={() => change((e) => (e.type === "text" ? { ...e, italic: !e.italic } : e))}><Italic size={16} aria-hidden /></button>
          </div>
          <div className="button-row">
            {([["left", AlignLeft], ["center", AlignCenter], ["right", AlignRight]] as const).map(([align, Icon]) => (
              <button key={align} type="button" className="icon-button" aria-label={`Align ${align}`} title={`Align ${align}`} aria-pressed={only.align === align}
                onClick={() => change((e) => (e.type === "text" ? { ...e, align } : e))}><Icon size={16} aria-hidden /></button>
            ))}
            <NumberField label="Size" value={only.fontSize} min={6} max={800} onChange={(fontSize) => change((e) => (e.type === "text" ? { ...e, fontSize } : e))} />
          </div>
        </>
      )}
      {coloured && (
        <ColorField label="Colour" value={coloured.color} onChange={(color) => change((e) => (e.type === "image" ? e : { ...e, color }), "colour")} />
      )}
      <label>Opacity
        <input type="range" min={5} max={100} value={Math.round(first.opacity * 100)} onChange={(event) => {
          const opacity = Number(event.target.value) / 100;
          change((e) => ({ ...e, opacity }), "opacity");
        }} />
      </label>
      {only && (
        <div className="number-fields">
          <NumberField label="X" value={only.x} onChange={(x) => change((e) => ({ ...e, x }))} />
          <NumberField label="Y" value={only.y} onChange={(y) => change((e) => ({ ...e, y }))} />
          <NumberField label="Width" value={only.width} min={12} max={8000} onChange={(width) => change((e) => ({ ...e, width }))} />
          {/* Text is always as tall as its words. */}
          {only.type !== "text" && <NumberField label="Height" value={only.height} min={12} max={8000} onChange={(height) => change((e) => ({ ...e, height }))} />}
          <NumberField label="Turn °" value={only.rotation} min={-360} max={360} onChange={(rotation) => change((e) => ({ ...e, rotation }))} />
        </div>
      )}
    </div>
  );
}
