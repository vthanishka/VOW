"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import hand from "@/public/desk/hand.webp";
import journal from "@/public/desk/journal.webp";

/** What the hand writes until someone types a dream of their own. */
const PAGES = [
  ["glowing skin era", "crack my exams", "sleep by 11"],
  ["get an internship", "gym, 4x a week", "make mummy proud"],
  ["my dream college", "long healthy hair", "my first salary"],
  ["speak up more", "eat well, feel good", "a job i love"],
];
/** The most that fits on the page. */
const LONGEST = 54;

/** An open journal with a real hand writing in it: a few dreams at first, then whatever is typed in the search. */
export function DreamJournal({ dream }: { dream: string }) {
  const typed = dream.trim().slice(0, LONGEST);
  const [page, setPage] = useState(0);
  const [shown, setShown] = useState(0);
  const [turning, setTurning] = useState(false);
  const [resting, setResting] = useState(false);
  const nib = useRef<HTMLSpanElement>(null);
  const arm = useRef<HTMLSpanElement>(null);
  const spread = useRef<HTMLAnchorElement>(null);
  const seen = useRef(true);
  const lines = typed ? [typed] : PAGES[page];
  const all = lines.join("\n");
  const written = typed ? all : all.slice(0, shown);

  useEffect(() => {
    const watcher = new IntersectionObserver(([entry]) => { seen.current = entry.isIntersecting; });
    watcher.observe(spread.current!);
    return () => watcher.disconnect();
  }, []);

  useEffect(() => {
    if (typed) return setTurning(false);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setShown(all.length);
    // Under the intro, or out of sight, the hand waits.
    const waiting = document.querySelector('.intro[data-phase="playing"]') || !seen.current;
    if (waiting) {
      const timer = setInterval(() => { if (seen.current && !document.querySelector('.intro[data-phase="playing"]')) setShown((n) => n + 1); }, 400);
      return () => clearInterval(timer);
    }
    if (shown < all.length) {
      const timer = setTimeout(() => setShown(shown + 1), all[shown] === "\n" ? 520 : all[shown] === " " ? 150 : 70 + ((shown * 37) % 60));
      return () => clearTimeout(timer);
    }
    const fade = setTimeout(() => setTurning(true), 3600);
    const next = setTimeout(() => { setTurning(false); setShown(0); setPage((page + 1) % PAGES.length); }, 4300);
    return () => { clearTimeout(fade); clearTimeout(next); };
  }, [typed, shown, all, page]);

  // Finished writing: the hand moves aside, so the words can be read.
  const finished = typed ? true : shown >= all.length;
  useEffect(() => {
    const timer = setTimeout(() => setResting(finished), finished ? 900 : 0);
    if (!finished || typed) setResting(false);
    return () => clearTimeout(timer);
  }, [finished, typed]);

  // The nib follows the last letter. While it's writing, the hand bobs a little.
  useLayoutEffect(() => {
    const at = nib.current!, words = at.offsetParent as HTMLElement, wide = spread.current!.clientWidth;
    const x = (words.offsetLeft + at.offsetLeft) / wide, y = (words.offsetTop + at.offsetTop) / wide;
    arm.current!.style.setProperty("--to-x", x.toFixed(4));
    arm.current!.style.setProperty("--to-y", (y + ((written.length % 3) - 1) * 0.004).toFixed(4));
  }, [written]);

  return (
    <Link ref={spread} href="/yearbook" draggable={false} className="thing thing-journal" style={{ "--depth": "12px" } as CSSProperties}>
      <span className="thing-body">
        <Image src={journal} alt="" priority draggable={false} sizes="46vw" />
        <span className="goals" data-turning={turning || undefined} data-typed={typed ? "" : undefined} aria-hidden>
          {written}<span ref={nib} className="nib" />
        </span>
        <span ref={arm} className="arm" data-resting={resting || undefined}><Image src={hand} alt="" priority draggable={false} sizes="22vw" /></span>
      </span>
      <span className="thing-label">Yearbook</span>
    </Link>
  );
}
