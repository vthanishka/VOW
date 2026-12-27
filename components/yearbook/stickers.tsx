"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { X } from "lucide-react";
import { Cover } from "@/components/picture";
import { photoSticker, stickerLabel, stickerPath, stickerUrl } from "@/lib/stickers";
import type { Chapter, Library } from "@/lib/types";
import { OBJECTS } from "./looks";

type Sticker = Chapter["stickers"][number];
/** Across, 0 to 100 is the left page and 100 to 200 the right one. Down, 100 is the bottom of a page of ordinary length. */
const PAGE_DOWN = 0.68;
const clamp = (value: number, most: number) => Math.max(2, Math.min(most, value));

/** Stickers and small things left on the pages. They wobble when poked. While decorating, they can be dragged, or moved with the arrow keys. */
export function PageStickers({ stickers, images, height, editing, onChange }: {
  stickers: Sticker[]; images: Library["images"]; height: number; editing: boolean; onChange: (stickers: Sticker[]) => void;
}) {
  const page = useRef<HTMLDivElement>(null);
  const [moving, setMoving] = useState<Sticker | null>(null);
  const lowest = height / PAGE_DOWN - 2;
  const place = (next: Sticker) => onChange([...stickers.filter((s) => s.id !== next.id), next]);

  function follow(event: PointerEvent, sticker: Sticker) {
    const box = page.current!.getBoundingClientRect();
    return { ...sticker, x: clamp(((event.clientX - box.left) / box.width) * 200, 198), y: clamp(((event.clientY - box.top) / box.width) * 100 / PAGE_DOWN, lowest) };
  }
  function onKeyDown(event: KeyboardEvent, sticker: Sticker) {
    const step = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    const next = step && { ...sticker, x: clamp(sticker.x + step[0], 198), y: clamp(sticker.y + step[1], lowest) };
    if (next) onChange(stickers.map((s) => (s.id === next.id ? next : s)));
    else if (event.key === "Delete" || event.key === "Backspace") onChange(stickers.filter((s) => s.id !== sticker.id));
    else return;
    event.preventDefault();
  }

  return (
    <div ref={page} className="page-stickers" data-editing={editing || undefined}>
      {stickers.map((saved) => {
        const s = moving?.id === saved.id ? moving : saved;
        const object = OBJECTS.find((o) => o.id === s.sticker), photo = photoSticker(s.sticker), mine = images[s.sticker];
        const shape = photo ?? mine;
        const label = object?.label ?? (mine ? "Your" : stickerLabel(s.sticker));
        const style = { left: `${s.x / 2}cqw`, top: `${s.y * PAGE_DOWN}cqw`, width: `${object?.width ?? (shape ? 10 * Math.sqrt(shape.width / shape.height) : 5)}cqw`, rotate: `${s.rotation}deg` };
        const picture = object ? <img src={`/desk/${object.id}.webp`} alt="" draggable={false} />
          : photo ? <img src={stickerUrl(photo.id)} alt="" draggable={false} />
          : mine ? <Cover image={{ ...mine, color: "transparent" }} />
          : <svg viewBox="0 0 100 100" aria-hidden fill={s.color}><path d={stickerPath(s.sticker)} /></svg>;
        if (!editing) {
          return (
            <span key={s.id} style={style} aria-hidden onClick={(e) => e.currentTarget.firstElementChild!.animate(
              [{ rotate: "0deg" }, { rotate: "-16deg", scale: 1.12 }, { rotate: "12deg" }, { rotate: "-7deg" }, { rotate: "0deg" }], { duration: 620, easing: "ease-out" })}>{picture}</span>
          );
        }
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
