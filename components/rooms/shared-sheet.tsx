"use client";

import { useRef, useState, type FormEvent, type KeyboardEvent, type PointerEvent } from "react";
import { ArrowUpToLine, Minus, Plus, RotateCcw, RotateCw, Trash2 } from "lucide-react";
import { ElementPicture } from "@/components/board-preview";
import { Notice } from "@/components/library-gate";
import type { Piece, Room, SheetItem } from "@/lib/rooms";
import { addToSheet, changeOnSheet, removeFromSheet } from "@/lib/rooms-store";
import { imagesOf, pieceLabel } from "./piece";
import { useTask } from "./use-task";

const COLORS = ["#ffdf6b", "#ffc4db", "#cbdcfa", "#bfe0c4"];
const within = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

/** Something new you make together. It only points at pieces people have revealed, so nothing here touches anyone's boards. */
export function SharedSheet({ room, me, pieces, items }: { room: Room; me: string; pieces: Piece[]; items: SheetItem[] }) {
  const sheet = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [moving, setMoving] = useState<{ id: string; x: number; y: number; fromX: number; fromY: number; moved: boolean } | null>(null);
  const { working, notice, run } = useTask();
  const byId = new Map(pieces.map((p) => [p.id, p]));
  // A piece someone stopped sharing simply isn't here any more.
  const shown = items.filter((i) => !i.pieceId || byId.has(i.pieceId)).sort((a, b) => a.z - b.z);
  const current = shown.find((i) => i.id === selected);
  const who = (id: string) => (id === me ? "you" : room.names[id] ?? "someone");
  const labelOf = (i: SheetItem) => (i.pieceId ? pieceLabel(byId.get(i.pieceId)!) : `Note: ${i.text.slice(0, 30)}`);
  const change = (i: SheetItem, part: Parameters<typeof changeOnSheet>[2]) => void run(() => changeOnSheet(room.id, i.id, part));
  const canRemove = (i: SheetItem) => i.authorId === me || i.pieceId !== null;

  const place = (event: PointerEvent) => {
    const box = sheet.current!.getBoundingClientRect();
    return { x: ((event.clientX - box.left) / box.width) * 100, y: ((event.clientY - box.top) / box.height) * 100 };
  };
  function drop(i: SheetItem) {
    if (moving?.moved) change(i, { x: moving.x, y: moving.y });
    // Kept until the new place comes back, so it doesn't jump.
    setMoving(null);
  }
  function onKeyDown(event: KeyboardEvent, i: SheetItem) {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (step) change(i, { x: within(i.x + step[0], 2, 98), y: within(i.y + step[1], 2, 98) });
    else if ((event.key === "Delete" || event.key === "Backspace") && canRemove(i)) void run(() => removeFromSheet(room.id, i.id), "Removed.");
    else return;
    event.preventDefault();
  }
  async function addNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget, data = new FormData(form), text = String(data.get("text")).trim();
    if (!text) return;
    if (await run(() => addToSheet(room.id, me, { pieceId: null, text, color: String(data.get("color")), x: 30 + Math.random() * 40, y: 30 + Math.random() * 40, width: 20, rotation: Math.round(Math.random() * 6 - 3), z: Date.now() }))) form.reset();
  }

  return (
    <div className="shared">
      <p>A new page that belongs to this room. Everyone who’s said yes can add to it and move things around. Your own boards never change.</p>
      <div className="shared-tools">
        <form onSubmit={addNote} className="note-form">
          <input name="text" aria-label="A note for the sheet" placeholder="Write a note" autoComplete="off" maxLength={300} />
          <span className="note-colours" role="radiogroup" aria-label="Note colour">{COLORS.map((c, i) => <input key={c} type="radio" name="color" value={c} defaultChecked={i === 0} aria-label={["Yellow", "Pink", "Blue", "Green"][i]} style={{ background: c }} />)}</span>
          <button type="submit" disabled={working}>Add note</button>
        </form>
        {pieces.length > 0 && (
          <ul className="sheet-pieces" aria-label="Add a piece">
            {pieces.map((p) => (
              <li key={p.id}><button type="button" aria-label={`Add ${pieceLabel(p)}`} title={`${pieceLabel(p)}, from ${who(p.ownerId)}`} disabled={working}
                onClick={() => void run(() => addToSheet(room.id, me, { pieceId: p.id, text: "", color: "#ffffff", x: 25 + Math.random() * 50, y: 30 + Math.random() * 40, width: 22, rotation: Math.round(Math.random() * 8 - 4), z: Date.now() }))}><ElementPicture element={p.element} images={imagesOf(p.element, p.image)} /></button></li>
            ))}
          </ul>
        )}
      </div>
      <div ref={sheet} className="sheet" onPointerDown={(e) => e.target === e.currentTarget && setSelected(null)}>
        {shown.length === 0 && <p>Nothing here yet. Start with a note, or a piece someone has shared.</p>}
        {shown.map((i) => {
          const at = moving?.id === i.id ? moving : i, piece = i.pieceId ? byId.get(i.pieceId)! : null;
          return (
            <button key={i.id} type="button" className="sheet-item" aria-pressed={selected === i.id} aria-label={`${labelOf(i)}, added by ${who(i.authorId)}. Move with the arrow keys.`}
              style={{ left: `${at.x}%`, top: `${at.y}%`, width: `${i.width}%`, rotate: `${i.rotation}deg` }} onFocus={() => setSelected(i.id)} onKeyDown={(e) => onKeyDown(e, i)}
              onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); const p = place(e); setSelected(i.id); setMoving({ id: i.id, x: i.x, y: i.y, fromX: p.x - i.x, fromY: p.y - i.y, moved: false }); }}
              onPointerMove={(e) => { if (moving?.id !== i.id) return; const p = place(e); setMoving({ ...moving, x: within(p.x - moving.fromX, 2, 98), y: within(p.y - moving.fromY, 2, 98), moved: true }); }}
              onPointerUp={() => drop(i)} onPointerCancel={() => setMoving(null)}>
              {piece ? <ElementPicture element={piece.element} images={imagesOf(piece.element, piece.image)} /> : <span className="sheet-note" style={{ background: i.color }}>{i.text}</span>}
              <span className="sheet-by">{piece && `${who(piece.ownerId)}’s piece, `.replace("you’s", "your")}added by {who(i.authorId)}</span>
            </button>
          );
        })}
      </div>
      <div className="sheet-actions" role="group" aria-label="Selected item">
        {current ? (
          <>
            <span className="item-name">{labelOf(current)}</span>
            <button type="button" className="icon-button" aria-label="Smaller" onClick={() => change(current, { width: within(current.width - 4, 8, 60) })}><Minus size={16} aria-hidden /></button>
            <button type="button" className="icon-button" aria-label="Bigger" onClick={() => change(current, { width: within(current.width + 4, 8, 60) })}><Plus size={16} aria-hidden /></button>
            <button type="button" className="icon-button" aria-label="Turn left" onClick={() => change(current, { rotation: current.rotation - 5 })}><RotateCcw size={16} aria-hidden /></button>
            <button type="button" className="icon-button" aria-label="Turn right" onClick={() => change(current, { rotation: current.rotation + 5 })}><RotateCw size={16} aria-hidden /></button>
            <button type="button" className="icon-button" aria-label="Bring to front" onClick={() => change(current, { z: Date.now() })}><ArrowUpToLine size={16} aria-hidden /></button>
            {canRemove(current) && <button type="button" className="icon-button" aria-label="Remove from sheet" onClick={() => void run(() => removeFromSheet(room.id, current.id), "Removed.")}><Trash2 size={16} aria-hidden /></button>}
          </>
        ) : <span className="muted">Select something to resize, turn or remove it.</span>}
      </div>
      <Notice notice={notice} />
    </div>
  );
}
