"use client";

import {
  AlignCenterHorizontal, AlignCenterVertical, AlignEndHorizontal, AlignEndVertical, AlignHorizontalSpaceAround, AlignStartHorizontal, AlignStartVertical, AlignVerticalSpaceAround,
} from "lucide-react";
import type { Direction, Side } from "@/lib/arrange";

const SIDES: [Side, string, typeof AlignStartVertical][] = [
  ["left", "Line up left edges", AlignStartVertical], ["centre", "Line up centres", AlignCenterVertical], ["right", "Line up right edges", AlignEndVertical],
  ["top", "Line up top edges", AlignStartHorizontal], ["middle", "Line up middles", AlignCenterHorizontal], ["bottom", "Line up bottom edges", AlignEndHorizontal],
];

/** For two or more things. Even gaps need three. */
export function LineUp({ count, onLineUp, onSpaceOut }: { count: number; onLineUp: (side: Side) => void; onSpaceOut: (direction: Direction) => void }) {
  return (
    <div className="line-up" role="group" aria-label="Line up and space out">
      {SIDES.map(([side, label, Icon]) => <button key={side} type="button" className="icon-button" aria-label={label} title={label} onClick={() => onLineUp(side)}><Icon size={18} aria-hidden /></button>)}
      <button type="button" className="space-out" disabled={count < 3} title={count < 3 ? "Choose three or more" : undefined} onClick={() => onSpaceOut("across")}><AlignHorizontalSpaceAround size={18} aria-hidden /> Space across</button>
      <button type="button" className="space-out" disabled={count < 3} title={count < 3 ? "Choose three or more" : undefined} onClick={() => onSpaceOut("down")}><AlignVerticalSpaceAround size={18} aria-hidden /> Space down</button>
    </div>
  );
}
