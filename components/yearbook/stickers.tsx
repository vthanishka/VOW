"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { X } from "lucide-react";
import { STICKERS, stickerPath } from "@/lib/stickers";
import type { Chapter } from "@/lib/types";

type Sticker = Chapter["stickers"][number];
const clamp = (value: number) => Math.max(2, Math.min(98, value));

/** Stickers stuck on a page. While decorating, they can be dragged, or moved with the arrow keys. */
export function PageStickers({ stickers, editing, onChange }: { stickers: Sticker[]; editing: boolean; onChange: (stickers: Sticker[]) => void }) {
  const page = useRef<HTMLDivElement>(null);
  const [moving, setMoving] = useState<Sticker | null>(null);
  const place = (next: Sticker) => onChange(stickers.map((s) => (s.id === next.id ? next : s)));

  function follow(event: PointerEvent, sticker: Sticker) {
    const box = page.current!.getBoundingClientRect();
    return { ...sticker, x: clamp(((event.clientX - box.left) / box.width) * 100), y: clamp(((event.clientY - box.top) / box.height) * 100) };
  }
  function onKeyDown(event: KeyboardEvent, sticker: Sticker) {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (step) place({ ...sticker, x: clamp(sticker.x + step[0]), y: clamp(sticker.y + step[1]) });
    else if (event.key === "Delete" || event.key === "Backspace") onChange(stickers.filter((s) => s.id !== sticker.id));
    else return;
    event.preventDefault();
  }

  return (
    <div ref={page} className="page-stickers" data-editing={editing || undefined}>
      {stickers.map((saved) => {
        const s = moving?.id === saved.id ? moving : saved;
        const label = STICKERS.find((k) => k.id === s.sticker)?.label ?? "Sticker";
        const style = { left: `${s.x}%`, top: `${s.y}%`, rotate: `${s.rotation}deg` };
        const picture = <svg viewBox="0 0 100 100" aria-hidden fill={s.color}><path d={stickerPath(s.sticker)} /></svg>;
        if (!editing) return <span key={s.id} style={style}>{picture}</span>;
        return (
          <span key={s.id} style={style}>
            <button type="button" className="sticker" aria-label={`${label} sticker. Move with the arrow keys.`} onKeyDown={(e) => onKeyDown(e, s)}
              onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setMoving(saved); }}
              onPointerMove={(e) => moving && setMoving(follow(e, moving))}
              onPointerUp={() => { if (moving && (moving.x !== saved.x || moving.y !== saved.y)) place(moving); setMoving(null); }}
              onPointerCancel={() => setMoving(null)}>{picture}</button>
            <button type="button" className="sticker-remove" aria-label={`Remove ${label} sticker`} onClick={() => onChange(stickers.filter((k) => k.id !== s.id))}><X size={12} aria-hidden /></button>
          </span>
        );
      })}
    </div>
  );
}
