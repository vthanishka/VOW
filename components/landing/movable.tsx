"use client";

import { useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent, type ReactNode } from "react";

/** The eight handles, as directions from the middle: corners resize evenly, edges stretch one way. */
const HANDLES = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]] as const;
const CURSORS = ["nwse-resize", "ns-resize", "nesw-resize", "ew-resize"];
const STILL = { x: 0, y: 0, sx: 1, sy: 1 };
/** Moving less than this is a click, so links still open. */
const CLICK_SLOP = 5;
const limit = (scale: number) => Math.min(2.4, Math.max(0.45, scale));

/** Something in a transform box, like in a design editor. Drag it to move it, or pull a handle to resize it. */
export function Movable({ children, tilt = 0, className = "", onMove }: {
  children: ReactNode; tilt?: number; className?: string; onMove: () => void;
}) {
  const box = useRef<HTMLSpanElement>(null);
  const [place, setPlace] = useState(STILL);
  const [busy, setBusy] = useState(false);
  const drag = useRef<{ x: number; y: number; from: typeof STILL; handle: readonly [number, number] | null } | null>(null);
  const dragged = useRef(false);

  function start(event: PointerEvent, handle: readonly [number, number] | null) {
    // A finger on the piece itself scrolls the page. Its handles still work.
    if (event.button !== 0 || (!handle && event.pointerType === "touch")) return;
    event.stopPropagation();
    dragged.current = false;
    drag.current = { x: event.clientX, y: event.clientY, from: place, handle };
  }

  function move(event: PointerEvent) {
    const now = drag.current;
    if (!now) return;
    const dx = event.clientX - now.x, dy = event.clientY - now.y;
    if (!dragged.current) {
      if (Math.hypot(dx, dy) < CLICK_SLOP) return;
      dragged.current = true;
      // Only now, because capturing straight away would swallow clicks on links.
      box.current!.setPointerCapture(event.pointerId);
      setBusy(true);
      onMove();
    }
    const { from, handle } = now;
    if (!handle) return setPlace({ ...from, x: from.x + dx, y: from.y + dy });

    // Work along the piece's own tilted edges, then turn the result back.
    const angle = (tilt * Math.PI) / 180, cos = Math.cos(angle), sin = Math.sin(angle);
    const along = dx * cos + dy * sin, down = dy * cos - dx * sin;
    const [hx, hy] = handle;
    const width = box.current!.offsetWidth, height = box.current!.offsetHeight;
    const w = width * from.sx, h = height * from.sy;
    let sx = from.sx, sy = from.sy;
    if (hx && hy) {
      const grow = 1 + (along * hx * w + down * hy * h) / (w * w + h * h);
      const kept = Math.min(2.4 / Math.max(sx, sy), Math.max(0.45 / Math.min(sx, sy), grow));
      sx *= kept;
      sy *= kept;
    } else if (hx) sx = limit((w + along * hx) / width);
    else sy = limit((h + down * hy) / height);
    // The opposite side stays where it is.
    const mx = (hx * (sx - from.sx) * width) / 2, my = (hy * (sy - from.sy) * height) / 2;
    setPlace({ sx, sy, x: from.x + mx * cos - my * sin, y: from.y + mx * sin + my * cos });
  }

  function stop() {
    drag.current = null;
    setBusy(false);
  }

  return (
    <span ref={box} className={`movable ${className}`} data-busy={busy || undefined} data-moved={place !== STILL || undefined}
      style={{ transform: `translate(${place.x}px, ${place.y}px) rotate(${tilt}deg)`, "--sx": place.sx, "--sy": place.sy } as CSSProperties}
      onPointerDown={(e) => start(e, null)} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop}
      onDragStart={(e) => e.preventDefault()}
      onClickCapture={(e: MouseEvent) => {
        if (!dragged.current) return;
        dragged.current = false;
        e.preventDefault();
        e.stopPropagation();
      }}>
      <span className="movable-content">{children}</span>
      <span className="transform-box" aria-hidden>
        {HANDLES.map(([x, y], i) => (
          <i key={i} style={{ left: `${50 + x * 50}%`, top: `${50 + y * 50}%`, cursor: CURSORS[i % 4] }} onPointerDown={(e) => start(e, [x, y])} />
        ))}
      </span>
    </span>
  );
}
