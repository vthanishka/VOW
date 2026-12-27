"use client";

import { AlignCenter, AlignLeft, AlignRight, Italic, Link2, Link2Off } from "lucide-react";
import { LINE_HEIGHT } from "@/components/board-preview";
import { ColorField, NumberField } from "@/components/editor/fields";
import { FONTS } from "@/lib/fonts";
import { FRAMES } from "@/lib/frames";
import { PAPERS } from "@/lib/materials";
import { photoSticker } from "@/lib/stickers";
import type { BoardElement, FontName, FrameName, PaperName } from "@/lib/types";

const WEIGHTS = [[400, "Regular"], [600, "Semibold"], [700, "Bold"]] as const;
const CENTRED = { x: 0.5, y: 0.5, zoom: 1 };

/** Settings for whatever is selected. A `step` name groups rapid changes into one undo. */
export function Inspector({ selected, change, lockRatio, onLockRatio }: {
  selected: BoardElement[];
  change: (change: (e: BoardElement) => BoardElement, step?: string) => void;
  lockRatio: boolean;
  onLockRatio: (lock: boolean) => void;
}) {
  const first = selected[0];
  const only = selected.length === 1 ? first : null;
  const coloured = selected.find((e): e is Exclude<BoardElement, { type: "image" }> => e.type !== "image" && !(e.type === "sticker" && photoSticker(e.sticker)));
  const crop = only?.type === "image" ? only.crop ?? CENTRED : CENTRED;
  const setCrop = (part: Partial<typeof CENTRED>) => change((e) => (e.type === "image" ? { ...e, crop: { ...(e.crop ?? CENTRED), ...part } } : e), "crop");

  /** Keeps the proportions when they're locked. */
  function resize(side: "width" | "height", value: number) {
    change((e) => {
      if (!lockRatio || e.type === "text") return { ...e, [side]: value };
      const scale = value / e[side];
      return { ...e, width: e.width * scale, height: e.height * scale };
    });
  }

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
      {(only?.type === "text" || only?.type === "note") && (
        <div className="button-row">
          <select aria-label="Font" value={only.font ?? "sans"} onChange={(event) => {
            const font = event.target.value as FontName;
            change((e) => (e.type === "text" || e.type === "note" ? { ...e, font } : e));
          }}>
            {FONTS.map(({ id, label }) => <option key={id} value={id} style={{ fontFamily: `var(--font-${id})` }}>{label}</option>)}
          </select>
          {only.type === "text" && (
            <select aria-label="Weight" value={only.weight ?? 400} onChange={(event) => {
              const weight = Number(event.target.value) as 400 | 600 | 700;
              change((e) => (e.type === "text" ? { ...e, weight } : e));
            }}>
              {WEIGHTS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
          )}
          {only.type === "note" && (
            <select aria-label="Paper" value={only.paper ?? "plain"} onChange={(event) => {
              const paper = event.target.value as PaperName;
              change((e) => (e.type === "note" ? { ...e, paper } : e));
            }}>
              {PAPERS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
            </select>
          )}
        </div>
      )}
      {only?.type === "text" && (
        <>
          <div className="button-row">
            {([["left", AlignLeft], ["center", AlignCenter], ["right", AlignRight]] as const).map(([align, Icon]) => (
              <button key={align} type="button" className="icon-button" aria-label={`Align ${align}`} title={`Align ${align}`} aria-pressed={only.align === align}
                onClick={() => change((e) => (e.type === "text" ? { ...e, align } : e))}><Icon size={16} aria-hidden /></button>
            ))}
            <button type="button" className="icon-button" aria-label="Italic" title="Italic" aria-pressed={only.italic}
              onClick={() => change((e) => (e.type === "text" ? { ...e, italic: !e.italic } : e))}><Italic size={16} aria-hidden /></button>
          </div>
          <div className="number-fields">
            <NumberField label="Size" value={only.fontSize} min={6} max={800} onChange={(fontSize) => change((e) => (e.type === "text" ? { ...e, fontSize } : e))} />
            <NumberField label="Lines %" value={Math.round((only.lineHeight ?? LINE_HEIGHT) * 100)} min={80} max={300} onChange={(percent) => change((e) => (e.type === "text" ? { ...e, lineHeight: percent / 100 } : e))} />
          </div>
        </>
      )}
      {only?.type === "image" && (
        <>
          <label>Frame
            <select value={only.frame ?? "none"} onChange={(event) => {
              const frame = event.target.value as FrameName;
              change((e) => (e.type === "image" ? { ...e, frame } : e));
            }}>
              {FRAMES.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
            </select>
          </label>
          <div className="button-row" role="group" aria-label="How the photo fits">
            {([["fill", "Fill"], ["fit", "Show all"]] as const).map(([fit, label]) => (
              <button key={fit} type="button" aria-pressed={(only.fit ?? "fill") === fit} onClick={() => change((e) => (e.type === "image" ? { ...e, fit } : e))}>{label}</button>
            ))}
          </div>
          {only.fit !== "fit" && (
            <>
              <label>Zoom in on it<input type="range" min={100} max={400} value={crop.zoom * 100} onChange={(e) => setCrop({ zoom: Number(e.target.value) / 100 })} /></label>
              <label>Show more left or right<input type="range" min={0} max={100} value={crop.x * 100} onChange={(e) => setCrop({ x: Number(e.target.value) / 100 })} /></label>
              <label>Show more top or bottom<input type="range" min={0} max={100} value={crop.y * 100} onChange={(e) => setCrop({ y: Number(e.target.value) / 100 })} /></label>
            </>
          )}
        </>
      )}
      {coloured && (
        <ColorField label={coloured.type === "shape" ? "Fill" : "Colour"} value={coloured.color} onChange={(color) => change((e) => (e.type === "image" ? e : { ...e, color }), "colour")} />
      )}
      {only?.type === "shape" && (
        <>
          <div className="number-fields">
            <NumberField label="Border" value={only.border?.width ?? 0} min={0} max={200} onChange={(width) => change((e) => (e.type === "shape" ? { ...e, border: { color: e.border?.color ?? "#493024", width } } : e))} />
            {only.shape === "rectangle" && <NumberField label="Corners" value={only.radius ?? 0} min={0} max={2000} onChange={(radius) => change((e) => (e.type === "shape" ? { ...e, radius } : e))} />}
          </div>
          {!!only.border?.width && (
            <ColorField label="Border colour" value={only.border.color} onChange={(color) => change((e) => (e.type === "shape" && e.border ? { ...e, border: { ...e.border, color } } : e), "border")} />
          )}
        </>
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
          <NumberField label="Width" value={only.width} min={12} max={8000} onChange={(width) => resize("width", width)} />
          {/* Text is always as tall as its words. */}
          {only.type !== "text" && <NumberField label="Height" value={only.height} min={12} max={8000} onChange={(height) => resize("height", height)} />}
          <NumberField label="Turn °" value={only.rotation} min={-360} max={360} onChange={(rotation) => change((e) => ({ ...e, rotation }))} />
        </div>
      )}
      <button type="button" aria-pressed={lockRatio} onClick={() => onLockRatio(!lockRatio)}>
        {lockRatio ? <Link2 size={16} aria-hidden /> : <Link2Off size={16} aria-hidden />} Keep proportions
      </button>
    </div>
  );
}
