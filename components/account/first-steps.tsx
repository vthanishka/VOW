"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Check, ChevronDown, X } from "lucide-react";
import { confetti } from "@/components/cute";
import type { Library } from "@/lib/types";

/** What each account has done with this card, in this browser. */
type Kept = { hidden?: boolean; small?: boolean; room?: boolean };
const keyFor = (id: string) => `vow:first-steps:${id}`;
function read(id: string): Kept {
  try { return JSON.parse(localStorage.getItem(keyFor(id)) ?? "{}") ?? {}; } catch { return {}; }
}
function write(id: string, kept: Kept) {
  try { localStorage.setItem(keyFor(id), JSON.stringify(kept)); } catch { /* It comes back next time. */ }
}
/** Rooms aren't in the library, so opening one is noted here. */
export const beenInRoom = (id: string) => { const kept = read(id); if (!kept.room) write(id, { ...kept, room: true }); };

/** A short list for someone new that ticks itself as they go. It never blocks anything, and one tap puts it away for good. */
export function FirstSteps({ id, library }: { id: string; library: Library }) {
  const [kept, setKept] = useState<Kept>({ hidden: true });
  const path = usePathname();
  // Looked at again on each page, as a Room may have been opened in between.
  useEffect(() => {
    const found = read(id);
    // On a phone it starts small, so it doesn't cover the photos.
    setKept({ ...found, small: found.small ?? innerWidth < 800 });
  }, [id, path]);
  const steps = [
    ["Save three photos you love", "/discover", library.saved.length >= 3],
    ["Make your first board", "/boards", library.boards.length > 0],
    ["Add a sticker, note or words to it", "/boards", library.boards.some((b) => b.elements.some((e) => e.type !== "image"))],
    ["Open a Room with a friend", "/rooms", Boolean(kept.room)],
  ] as const;
  const done = steps.filter((s) => s[2]).length, all = done === steps.length;
  const before = useRef<number | null>(null);
  const [party, setParty] = useState(false);
  useEffect(() => {
    if (kept.hidden) return;
    if (all && before.current !== null && before.current < steps.length) { setParty(true); confetti(innerWidth - 180, innerHeight - 160); }
    before.current = done;
  }, [all, done, kept.hidden, steps.length]);
  const keep = (change: Kept) => { const next = { ...read(id), ...change }; write(id, next); setKept(next); };

  if (kept.hidden || (all && !party)) return null;
  if (all) return (
    <section className="first-steps" role="status"><h2>That’s everything.</h2><p>You’re officially a dreamer. Go make something pretty.</p><button type="button" onClick={() => { keep({ hidden: true }); setParty(false); }}>OK</button></section>
  );
  if (kept.small) return <button type="button" className="first-steps-pill" onClick={() => keep({ small: false })}>First steps <span>{done} of {steps.length}</span></button>;
  return (
    <section className="first-steps" aria-labelledby="first-steps">
      <div className="first-steps-tools">
        <button type="button" className="icon-button" aria-label="Make this small" title="Make this small" onClick={() => keep({ small: true })}><ChevronDown size={16} aria-hidden /></button>
        <button type="button" className="icon-button" aria-label="Hide first steps" title="Hide" onClick={() => keep({ hidden: true })}><X size={16} aria-hidden /></button>
      </div>
      <h2 id="first-steps">First steps</h2>
      <progress max={steps.length} value={done} aria-label={`${done} of ${steps.length} done`} />
      <ol>
        {steps.map(([words, href, ticked]) => (
          <li key={words} data-done={ticked || undefined}>
            <i aria-hidden>{ticked && <Check size={13} strokeWidth={3} />}</i>
            {ticked ? <span>{words}<span className="visually-hidden">, done</span></span> : <Link href={href}>{words}</Link>}
          </li>
        ))}
      </ol>
    </section>
  );
}
