"use client";

import Image from "next/image";
import { useEffect, useRef, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { MousePointer2 } from "lucide-react";
import carnations from "@/public/photos/starter/faded-carnations.webp";
import blossom from "@/public/photos/starter/blossom-on-a-blue-sky.webp";
import crown from "@/public/photos/starter/crown-of-flowers.webp";
import meadow from "@/public/photos/starter/dolomite-meadow.webp";
import swim from "@/public/photos/starter/floating-in-clear-water.webp";
import dress from "@/public/photos/starter/floral-maxi-dress-on-the-road.webp";
import graduate from "@/public/photos/starter/graduation-day.webp";
import stage from "@/public/photos/starter/hands-up-at-the-concert.webp";
import dusk from "@/public/photos/starter/paris-at-dusk.webp";
import peonies from "@/public/photos/starter/peonies-in-a-jug.webp";
import violet from "@/public/photos/starter/seoul-in-violet.webp";
import peak from "@/public/photos/starter/snowy-peak-still-water.webp";
import tokyo from "@/public/photos/starter/neon-street-in-tokyo.webp";
import lights from "@/public/photos/starter/red-concert-lights.webp";

/** Each letter is a window onto two photos that take turns. */
const LETTERS = [["V", dusk, tokyo], ["O", lights, carnations], ["W", violet, peak]] as const;
const PRINTS = [crown, swim, dress, blossom, graduate, meadow, peonies, stage];
/** The eight handles, as directions from the middle. */
const HANDLES = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]] as const;
const CURSORS = ["nwse-resize", "ns-resize", "nesw-resize", "ew-resize"];
/** How far the mouse travels between one print and the next. */
const STRIDE = 150;
const FULL = { x: 0, y: 0, w: 1, h: 1 };
type Box = typeof FULL;
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The end of the home page. Scrolling pulls VOW out by its corner until it fills the screen, the mouse
 * drops prints, and any handle can be pulled: the word stretches, then springs back.
 */
export function Finale({ children }: { children: ReactNode }) {
  const footer = useRef<HTMLElement>(null);
  const word = useRef<HTMLDivElement>(null);
  const size = useRef<HTMLSpanElement>(null);
  const prints = useRef<HTMLDivElement>(null);
  const grown = useRef<Box>(FULL);
  const pull = useRef<{ x: number; y: number; hx: number; hy: number } | null>(null);
  const last = useRef({ x: 0, y: 0, next: 0 });

  function show(box: Box) {
    const el = word.current!;
    for (const [name, value] of Object.entries(box)) el.style.setProperty(`--${name}`, value.toFixed(4));
    size.current!.textContent = `${Math.round(el.offsetWidth * box.w)} × ${Math.round(el.offsetHeight * box.h)}`;
  }

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const box = footer.current!.getBoundingClientRect();
      if (box.top < innerHeight * 2) footer.current!.dataset.near = "";
      if (pull.current || box.top > innerHeight) return;
      // From the footer peeking in, until a little before the page ends.
      const at = still() ? 1 : Math.max(0, Math.min(1, (innerHeight - box.top - innerHeight * 0.3) / (box.height - innerHeight * 0.34)));
      const wide = 1 - (1 - at) ** 1.6, tall = at * at * (3 - 2 * at);
      grown.current = at === 1 ? FULL : { x: 0, y: 0, w: 0.2 + 0.8 * wide, h: 0.14 + 0.86 * tall };
      footer.current!.toggleAttribute("data-grown", at === 1);
      show(grown.current);
    };
    const onScroll = () => { frame ||= requestAnimationFrame(measure); };
    measure();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => { cancelAnimationFrame(frame); removeEventListener("scroll", onScroll); removeEventListener("resize", onScroll); };
  }, []);

  function start(event: PointerEvent, hx: number, hy: number) {
    if (event.button !== 0) return;
    event.preventDefault();
    word.current!.setPointerCapture(event.pointerId);
    pull.current = { x: event.clientX, y: event.clientY, hx, hy };
    word.current!.dataset.pulled = "";
  }

  function stretch(event: PointerEvent) {
    const now = pull.current;
    if (!now) return;
    const from = grown.current, el = word.current!;
    const reach = (moved: number, whole: number, scale: number) => Math.max(0.12 - scale, Math.min(0.12, moved / whole));
    const dw = reach((event.clientX - now.x) * now.hx, el.offsetWidth, from.w), dh = reach((event.clientY - now.y) * now.hy, el.offsetHeight, from.h);
    // The opposite side stays where it is.
    show({ w: from.w + dw, h: from.h + dh, x: from.x - (now.hx < 0 ? dw : 0), y: from.y - (now.hy < 0 ? dh : 0) });
  }

  function letGo() {
    if (!pull.current) return;
    pull.current = null;
    delete word.current!.dataset.pulled;
    show(grown.current);
  }

  /** Drops the next print under the mouse. It lies there a moment, then falls away. */
  function scatter(event: PointerEvent) {
    if (pull.current || still() || (event.target as Element).closest("a, button")) return;
    const box = footer.current!.getBoundingClientRect(), x = event.clientX - box.left, y = event.clientY - box.top;
    const { current: was } = last;
    if (event.type === "pointermove" && (event.pointerType !== "mouse" || Math.hypot(x - was.x, y - was.y) < STRIDE)) return;
    const print = prints.current!.children[was.next % PRINTS.length] as HTMLElement;
    const lean = Math.max(-16, Math.min(16, (x - was.x) / 9)) + (was.next % 2 ? 5 : -5);
    last.current = { x, y, next: was.next + 1 };
    print.style.left = `${x}px`;
    print.style.top = `${y}px`;
    print.style.zIndex = String(was.next);
    print.getAnimations().forEach((a) => a.cancel());
    print.animate([
      { opacity: 0, transform: `translate(-50%, -50%) rotate(${lean * 2}deg) scale(1.5)`, easing: "cubic-bezier(.2, .9, .3, 1.2)" },
      { opacity: 1, transform: `translate(-50%, -50%) rotate(${lean}deg) scale(1)`, offset: 0.16 },
      { opacity: 1, transform: `translate(-50%, -50%) rotate(${lean}deg) scale(1)`, offset: 0.62, easing: "cubic-bezier(.5, 0, .9, .5)" },
      { opacity: 0, transform: `translate(-50%, 60%) rotate(${lean * 2.4}deg) scale(.9)` },
    ], { duration: 1900 });
  }

  return (
    <footer ref={footer} className="finale" onPointerMove={scatter} onPointerDown={scatter}>
      <div ref={word} className="finale-word" role="img" aria-label="VOW" onPointerMove={stretch} onPointerUp={letGo} onPointerCancel={letGo}>
        <div className="finale-letters" aria-hidden>
          {LETTERS.map(([letter, ...photos]) => (
            <b key={letter}>{letter}{photos.map((photo, i) => <span key={i} style={{ "--photo": `url(${photo.src})` } as CSSProperties}>{letter}</span>)}</b>
          ))}
        </div>
        <div className="finale-box" aria-hidden>
          {HANDLES.map(([x, y], i) => (
            <i key={i} style={{ left: `${50 + x * 50}%`, top: `${50 + y * 50}%`, cursor: CURSORS[i % 4] }} onPointerDown={(e) => { e.stopPropagation(); start(e, x, y); }} />
          ))}
          <span ref={size} className="finale-size" />
          <MousePointer2 className="finale-cursor" size={30} />
        </div>
      </div>
      <div ref={prints} className="finale-prints" aria-hidden>
        {PRINTS.map((photo) => <span key={photo.src}><Image src={photo} alt="" sizes="200px" draggable={false} /></span>)}
      </div>
      {children}
    </footer>
  );
}
