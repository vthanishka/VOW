"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import "./dream-boards.css";

/** Where a piece lies: the middle in % of the board, its width in hundredths of the board, its tilt and its layer. */
type Spot = [x: number, y: number, width: number, tilt: number, layer: number];
type Piece = { at: Spot; kind: string; body?: ReactNode; style?: Record<string, string> };

/** A ripped edge: uneven little steps all the way round. The same number always rips the same way. */
function ripped(seed: number, depth = 1.6, steps = 22) {
  let n = seed * 7919 + 13;
  const bit = () => { n = (n * 16807) % 2147483647; return ((n / 2147483647) * depth).toFixed(2); };
  const along = Array.from({ length: steps }, (_, i) => ((i * 100) / steps).toFixed(1));
  return `polygon(${[
    ...along.map((a) => `${a}% ${bit()}%`), ...along.map((a) => `calc(100% - ${bit()}%) ${a}%`),
    ...along.map((a) => `calc(100% - ${a}%) calc(100% - ${bit()}%)`), ...along.map((a) => `${bit()}% calc(100% - ${a}%)`),
  ].join(",")})`;
}

const SIZES = "(max-width: 900px) 40vw, 26vw";
const starter = (name: string) => `/photos/starter/${name}.webp`;
const cut = (name: string, width: number, height: number, ...at: Spot): Piece =>
  ({ at, kind: "cutout", body: <Image src={`/cut/${name}.webp`} alt="" width={width} height={height} sizes={SIZES} /> });
const torn = (name: string, ratio: string, ink: string | null, ...at: Spot): Piece => ({
  at, kind: ink ? "torn duo" : "torn",
  body: <span className="torn-paper" style={{ clipPath: ripped(at[0]) }}><span style={{ aspectRatio: ratio, clipPath: ripped(at[1]), background: ink ?? undefined }}><Image src={starter(name)} alt="" fill sizes={SIZES} /></span></span>,
});
const instant = (name: string, note: string, ...at: Spot): Piece =>
  ({ at, kind: "instant", body: <><span className="instant-photo"><Image src={starter(name)} alt="" fill sizes="16vw" /></span><b>{note}</b></> });
const sheet = (color: string, ratio: string, ...at: Spot): Piece => ({ at, kind: "sheet", style: { background: color, aspectRatio: ratio, clipPath: ripped(at[0], 2.4, 16) } });
const words = (text: string, look: "serif" | "bold", ...at: Spot): Piece => ({ at, kind: `words words-${look}`, body: text });

const BOARDS: { name: string; pieces: Piece[] }[] = [
  { name: "the big trip", pieces: [
    sheet("var(--sky)", "1.5", 47, 52, 52, -3, 1), torn("paris-at-dusk", "3/2", "#8fb2ee", 24, 62, 38, -3, 2), torn("planning-a-trip-to-paris", "4/3", null, 78, 66, 32, 4, 3),
    sheet("var(--cherry)", "1", 50, 50, 28, 5, 4), cut("taking-the-picture", 476, 685, 50, 57, 29, 0, 8), cut("camera-on-a-map", 573, 516, 73, 25, 19, -8, 9),
    instant("window-seat", "see u up there", 90, 27, 16, 7, 10), cut("coffee-and-a-croissant", 658, 488, 13, 85, 18, 5, 11), instant("crepe-stall-in-paris", "crêpes first", 12, 30, 17, -7, 10),
    words("out of office", "bold", 32, 27, 0, -5, 12), words("bon voyage", "serif", 69, 89, 0, -4, 13),
  ] },
  { name: "main character year", pieces: [
    sheet("var(--cherry)", "1.15", 53, 51, 48, 2, 1), torn("journal-and-a-croissant", "3/2", null, 22, 60, 36, 3, 2), torn("pink-desk", "4/3", "#f2b9c8", 82, 29, 30, -3, 3),
    sheet("var(--sky)", ".95", 52, 47, 34, -4, 4), cut("crown-of-flowers", 679, 674, 52, 58, 44, 0, 8), cut("cherries-in-a-blue-bowl", 760, 545, 13, 85, 23, -5, 11),
    instant("graduation-day", "did it.", 80, 68, 16, -6, 9), instant("best-friends-in-sunglasses", "my people", 92, 60, 15, 8, 10),
    words("no notes", "bold", 29, 20, 0, 5, 12), words("main character", "serif", 74, 91, 0, -3, 13),
  ] },
  { name: "my dream home", pieces: [
    sheet("var(--sky)", "1.3", 57, 56, 50, -2, 1), torn("bright-living-room", "3/2", null, 27, 64, 40, -2, 2), torn("shelves-of-books", "4/3", "#8fb2ee", 80, 29, 31, 3, 3),
    sheet("var(--cocoa)", ".85", 57, 46, 25, 4, 4), cut("yellow-rocking-chair", 759, 674, 58, 62, 40, 0, 8), cut("peonies-in-a-jug", 538, 727, 89, 63, 20, 3, 12),
    instant("attic-bedroom", "sundays here", 11, 32, 16, -6, 9), words("my own keys", "serif", 38, 18, 0, -4, 13), words("no roommates", "bold", 31, 91, 0, 3, 12),
  ] },
];

/** Three boards to try on. Picking one clears the board and lays the next one down, piece by piece. */
export function DreamBoards() {
  const [picked, setPicked] = useState(0);
  const [shown, setShown] = useState<number | null>(null);
  const board = useRef<HTMLDivElement>(null);
  const clearing = shown !== null && shown !== picked;

  useEffect(() => {
    const watcher = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setShown((s) => s ?? 0); watcher.disconnect(); } }, { threshold: 0.35 });
    watcher.observe(board.current!);
    return () => watcher.disconnect();
  }, []);
  useEffect(() => {
    if (!clearing) return;
    const timer = setTimeout(() => setShown(picked), 520);
    return () => clearTimeout(timer);
  }, [clearing, picked]);

  return (
    <section className="dream-boards" aria-labelledby="dream-boards-title">
      <h2 id="dream-boards-title">Pick a dream. <em>Watch it land.</em></h2>
      <div className="dream-tabs" role="group" aria-label="Dreams">
        {BOARDS.map(({ name }, i) => <button key={name} type="button" aria-pressed={i === picked} onClick={() => setPicked(i)}>{name}</button>)}
        <Link href="/boards" className="solid-link">Make your own</Link>
      </div>
      <div ref={board} className="dream-board" role="img" aria-label={`A finished vision board: ${BOARDS[picked].name}`}>
        {shown !== null && (
          <div key={shown} className="dream-pieces" data-clearing={clearing || undefined}>
            {BOARDS[shown].pieces.map(({ at: [x, y, width, tilt, layer], kind, body, style }, i) => (
              <div key={i} className="dream-piece" style={{ left: `${x}%`, top: `${y}%`, width: width ? `${width}%` : "max-content", zIndex: layer, "--tilt": `${tilt}deg`, "--i": i } as CSSProperties}>
                <div className={kind} style={style}>{body}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
