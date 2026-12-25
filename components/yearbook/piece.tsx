"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { Move, Scaling } from "lucide-react";
import type { Place } from "@/lib/types";
import { keepOnSpread } from "@/lib/yearbooks";

const interactive = "a, button";

/** Something stuck on the spread: drag it anywhere, turn or stretch it by its corner, or click it. */
export function Piece({ place, order, name, kind, tools, onMove, onOpen, children }: {
  place: Place; order: number; name: string; kind: string; tools?: ReactNode; onMove: (place: Place) => void; onOpen: () => void; children: ReactNode;
}) {
  const ref = useRef<HTMLLIElement>(null);
  const [draft, setDraft] = useState<Place | null>(null);
  const drag = useRef<{ how: "move" | "shape"; x: number; y: number; cx: number; cy: number; unit: number; moved: boolean } | null>(null);
  const now = draft ?? place;

  function start(event: PointerEvent<HTMLElement>, how: "move" | "shape") {
    if (event.button) return;
    const box = ref.current!.getBoundingClientRect(), spread = ref.current!.parentElement!.getBoundingClientRect();
    drag.current = { how, x: event.clientX, y: event.clientY, cx: box.left + box.width / 2, cy: box.top + box.height / 2, unit: spread.width / 100, moved: false };
  }
  function move(event: PointerEvent<HTMLElement>) {
    const d = drag.current;
    if (!d) return;
    // A small slip of the hand is still a click.
    if (!d.moved && Math.hypot(event.clientX - d.x, event.clientY - d.y) < 5) return;
    if (!d.moved) { d.moved = true; event.currentTarget.setPointerCapture(event.pointerId); }
    if (d.how === "move") return setDraft(keepOnSpread({ ...place, x: place.x + (event.clientX - d.x) / d.unit, y: place.y + (event.clientY - d.y) / d.unit }));
    const before = [d.x - d.cx, d.y - d.cy], after = [event.clientX - d.cx, event.clientY - d.cy];
    const width = Math.max(11, Math.min(44, place.width * (Math.hypot(...after) / Math.hypot(...before))));
    const turn = ((Math.atan2(after[1], after[0]) - Math.atan2(before[1], before[0])) * 180) / Math.PI;
    setDraft(keepOnSpread({ ...place, width, x: place.x - (width - place.width) / 2, rotation: place.rotation + turn }));
  }
  function stop() {
    if (drag.current?.moved && draft) onMove(draft);
    // The click that ends a drag comes right after this, and mustn't count.
    setTimeout(() => { drag.current = null; });
    setDraft(null);
  }
  const cancel = () => { drag.current = null; setDraft(null); };
  const grip = (how: "move" | "shape") => ({
    onPointerDown: (e: PointerEvent<HTMLElement>) => start(e, how), onPointerMove: move, onPointerUp: stop, onPointerCancel: cancel,
  });
  function keys(event: KeyboardEvent, steps: Record<string, Partial<Place>>) {
    const step = steps[event.key];
    if (!step) return;
    event.preventDefault();
    onMove({ ...place, ...step });
  }

  return (
    <li ref={ref} className={`scrap-piece ${kind}`} data-held={draft ? "" : undefined}
      style={{ left: `${now.x}cqw`, top: `${now.y}cqw`, width: `${now.width}cqw`, rotate: `${now.rotation}deg`, zIndex: draft ? 99 : order, animationDelay: `${.12 + Math.min(order, 9) * .06}s` }}>
      <div className="scrap-body" {...grip("move")} onDragStart={(e) => e.preventDefault()}
        onClick={(e) => { if (!drag.current?.moved && !(e.target as Element).closest(interactive)) onOpen(); }}>
        {children}
      </div>
      <div className="scrap-tools">
        {tools}
        <button type="button" className="icon-button scrap-grip" aria-label={`Move ${name}. Use the arrow keys.`} title="Move" {...grip("move")}
          onKeyDown={(e) => keys(e, { ArrowLeft: { x: place.x - 1 }, ArrowRight: { x: place.x + 1 }, ArrowUp: { y: place.y - 1 }, ArrowDown: { y: place.y + 1 } })}><Move size={14} aria-hidden /></button>
      </div>
      <button type="button" className="scrap-corner" aria-label={`Resize and turn ${name}. Up and down resize, left and right turn.`} title="Resize and turn" {...grip("shape")}
        onKeyDown={(e) => keys(e, { ArrowLeft: { rotation: place.rotation - 2 }, ArrowRight: { rotation: place.rotation + 2 }, ArrowUp: { width: place.width + 1 }, ArrowDown: { width: place.width - 1 } })}><Scaling size={13} aria-hidden /></button>
    </li>
  );
}
