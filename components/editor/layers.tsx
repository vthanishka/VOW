"use client";

import { useState, type DragEvent } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff, Lock, LockOpen, Pencil } from "lucide-react";
import { elementLabel } from "@/lib/element-label";
import type { BoardElement, ImageAsset } from "@/lib/types";

const DRAG_TYPE = "application/x-vow-layer";

/** Everything on the board, front to back. Drag to change the order, or use the arrows. */
export function Layers({ elements, images, selected, onSelect, onMove, onChange }: {
  elements: BoardElement[];
  images: Record<string, ImageAsset>;
  selected: string[];
  onSelect: (ids: string[]) => void;
  /** Moves an item to a place in the back-to-front order. */
  onMove: (id: string, to: number) => void;
  onChange: (id: string, change: (e: BoardElement) => BoardElement) => void;
}) {
  const [renaming, setRenaming] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);

  return (
    <section>
      <h2>Layers</h2>
      {elements.length === 0 && <p className="muted">Things you add appear here.</p>}
      <ol className="layers">
        {elements.map((e, i) => ({ e, i })).reverse().map(({ e, i }) => {
          const label = elementLabel(e, images), isSelected = selected.includes(e.id);
          const rename = (value: string) => {
            setRenaming(null);
            const name = value.trim().slice(0, 60);
            if (name !== label) onChange(e.id, (old) => ({ ...old, name: name || undefined }));
          };
          return (
            <li key={e.id} data-hidden={e.hidden || undefined} data-selected={isSelected || undefined} data-over={over === e.id || undefined} draggable={renaming !== e.id}
              onDragStart={(event: DragEvent) => { event.dataTransfer.setData(DRAG_TYPE, e.id); event.dataTransfer.effectAllowed = "move"; }}
              onDragOver={(event) => { if (event.dataTransfer.types.includes(DRAG_TYPE)) { event.preventDefault(); setOver(e.id); } }}
              onDragLeave={() => setOver(null)}
              onDrop={(event) => {
                setOver(null);
                const id = event.dataTransfer.getData(DRAG_TYPE);
                if (!id) return;
                event.preventDefault();
                onMove(id, i);
              }}>
              {renaming === e.id ? (
                <input className="layer-rename" aria-label={`New name for ${label}`} autoFocus defaultValue={label} maxLength={60}
                  onFocus={(event) => event.currentTarget.select()} onBlur={(event) => rename(event.currentTarget.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") event.currentTarget.blur();
                    if (event.key === "Escape") setRenaming(null);
                  }} />
              ) : (
                <button type="button" className="layer-name" title={label} aria-pressed={isSelected} onDoubleClick={() => setRenaming(e.id)}
                  onClick={(event) => onSelect(!event.shiftKey ? [e.id] : isSelected ? selected.filter((id) => id !== e.id) : [...selected, e.id])}>{label}</button>
              )}
              {isSelected && (
                <>
                  <button type="button" className="icon-button" aria-label={`Rename ${label}`} title="Rename" onClick={() => setRenaming(e.id)}><Pencil size={13} aria-hidden /></button>
                  <button type="button" className="icon-button" aria-label={`Move ${label} forward`} title="Forward" disabled={i === elements.length - 1} onClick={() => onMove(e.id, i + 1)}><ArrowUp size={14} aria-hidden /></button>
                  <button type="button" className="icon-button" aria-label={`Move ${label} back`} title="Back" disabled={i === 0} onClick={() => onMove(e.id, i - 1)}><ArrowDown size={14} aria-hidden /></button>
                </>
              )}
              <button type="button" className="icon-button" aria-label={`${e.locked ? "Unlock" : "Lock"} ${label}`} title={e.locked ? "Unlock" : "Lock"}
                onClick={() => onChange(e.id, (old) => ({ ...old, locked: !old.locked }))}>{e.locked ? <Lock size={14} aria-hidden /> : <LockOpen size={14} aria-hidden />}</button>
              <button type="button" className="icon-button" aria-label={`${e.hidden ? "Show" : "Hide"} ${label}`} title={e.hidden ? "Show" : "Hide"}
                onClick={() => onChange(e.id, (old) => ({ ...old, hidden: !old.hidden }))}>{e.hidden ? <EyeOff size={14} aria-hidden /> : <Eye size={14} aria-hidden />}</button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
