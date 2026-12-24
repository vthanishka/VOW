"use client";

import { CUTS, PaperCut } from "@/components/paper-cut";
import { useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";

/** The eight handles, as directions from the middle: corners resize evenly, edges stretch one way. */
const HANDLES = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]] as const;
const CURSORS = ["nwse-resize", "ns-resize", "nesw-resize", "ew-resize"];
/** The papers a tap goes through. landing.css has their colours. */
const PAPERS = ["white", "blue", "wine", "blush"] as const;
const STILL = { x: 0, y: 0, sx: 1, sy: 1 };
/** Moving less than this is a tap. */
const TAP_SLOP = 5;
const limit = (scale: number) => Math.min(2.4, Math.max(0.45, scale));

/** Words cut out of paper that can be moved like in a design editor: drag them, pull a handle to resize them, or tap them to change the paper. */
export function Movable({ children, cut, paper = "white", tilt = 0, onTouched }: {
  children: ReactNode; cut: keyof typeof CUTS; paper?: (typeof PAPERS)[number]; tilt?: number; onTouched: () => void;
}) {
  const box = useRef<HTMLSpanElement>(null);
  const [place, setPlace] = useState(STILL);
  const [color, setColor] = useState(PAPERS.indexOf(paper));
  const [busy, setBusy] = useState(false);
  const drag = useRef<{ x: number; y: number; from: typeof STILL; handle: readonly [number, number] | null; moved: boolean } | null>(null);

  function start(event: PointerEvent, handle: readonly [number, number] | null) {
    if (event.button !== 0 || drag.current) return;
    event.stopPropagation();
    // Straight away, so a quick flick can't slip off the word before the drag begins.
    box.current!.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, y: event.clientY, from: place, handle, moved: false };
  }

  function move(event: PointerEvent) {
    const now = drag.current;
    if (!now) return;
    const dx = event.clientX - now.x, dy = event.clientY - now.y;
    if (!now.moved) {
      if (Math.hypot(dx, dy) < TAP_SLOP) return;
      now.moved = true;
      setBusy(true);
      onTouched();
    }
    const { from, handle } = now;
    if (!handle) return setPlace({ ...from, x: from.x + dx, y: from.y + dy });

    // Work along the word's own tilted edges, then turn the result back.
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

  function stop(tapped: boolean) {
    if (tapped && drag.current && !drag.current.moved && !drag.current.handle) {
      setColor((color + 1) % PAPERS.length);
      onTouched();
    }
    drag.current = null;
    setBusy(false);
  }

  return (
    <span ref={box} className={`movable paper-${PAPERS[color]}`} data-busy={busy || undefined} data-moved={place !== STILL || undefined}
      style={{ transform: `translate(${place.x}px, ${place.y}px) rotate(${tilt}deg)`, "--sx": place.sx, "--sy": place.sy } as CSSProperties}
      onPointerDown={(e) => start(e, null)} onPointerMove={move} onPointerUp={() => stop(true)} onPointerCancel={() => stop(false)}>
      <span className="movable-content"><PaperCut cut={cut} />{children}</span>
      <span className="transform-box" aria-hidden>
        {HANDLES.map(([x, y], i) => (
          <i key={i} style={{ left: `${50 + x * 50}%`, top: `${50 + y * 50}%`, cursor: CURSORS[i % 4] }} onPointerDown={(e) => start(e, [x, y])} />
        ))}
      </span>
    </span>
  );
}
