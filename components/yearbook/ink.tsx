"use client";

import { useState, type PointerEvent } from "react";
import type { InkLine } from "@/lib/types";

export type Pen = { color: string; size: number; erasing: boolean };

/** A line through the middles of the points, so a shaky hand still looks smooth. */
function pathOf(p: number[]) {
  if (p.length < 4) return `M${p[0]} ${p[1]}h.1`;
  let d = `M${p[0]} ${p[1]}`;
  for (let i = 2; i < p.length - 2; i += 2) d += `Q${p[i]} ${p[i + 1]} ${(p[i] + p[i + 2]) / 2} ${(p[i + 1] + p[i + 3]) / 2}`;
  return `${d}L${p[p.length - 2]} ${p[p.length - 1]}`;
}

/** What someone drew on the spread. With a pen in hand it covers the pages and catches every stroke. */
export function Ink({ lines, height, pen, onChange }: { lines: InkLine[]; height: number; pen: Pen | null; onChange: (lines: InkLine[]) => void }) {
  const [line, setLine] = useState<InkLine | null>(null);
  const at = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect(), scale = 1000 / box.width;
    return [Math.round((event.clientX - box.left) * scale), Math.round((event.clientY - box.top) * scale)];
  };
  const erase = (id: string) => pen?.erasing && onChange(lines.filter((l) => l.id !== id));
  const finish = () => { if (line) onChange([...lines, line]); setLine(null); };

  return (
    <svg className="ink" viewBox={`0 0 1000 ${height * 10}`} data-drawing={pen ? (pen.erasing ? "erase" : "draw") : undefined}
      role="img" aria-label={lines.length ? "Your drawing" : "Nothing drawn yet"} aria-hidden={!lines.length && !pen}
      onPointerDown={(e) => {
        if (!pen || pen.erasing || e.button) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        setLine({ id: crypto.randomUUID(), color: pen.color, size: pen.size, points: at(e) });
      }}
      onPointerMove={(e) => {
        if (!line) return;
        const [x, y] = at(e), p = line.points;
        if (Math.hypot(x - p[p.length - 2], y - p[p.length - 1]) >= 3) setLine({ ...line, points: [...p, x, y] });
      }}
      onPointerUp={finish} onPointerCancel={() => setLine(null)}>
      {[...lines, ...(line ? [line] : [])].map((l) => (
        <g key={l.id} onPointerDown={() => erase(l.id)} onPointerEnter={(e) => { if (e.buttons) erase(l.id); }}>
          <path d={pathOf(l.points)} stroke={l.color} strokeWidth={l.size} />
          {pen?.erasing && <path d={pathOf(l.points)} stroke="transparent" strokeWidth={18} />}
        </g>
      ))}
    </svg>
  );
}
