"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { CUTS, PaperCut } from "@/components/paper-cut";
import { forgetIntro, introSeen, markIntroSeen, REPLAY_EVENT } from "@/lib/intro-seen";
import "./intro.css";

/** When each part happens, in milliseconds: the box is dragged out, tilted, cut round, and then held for a moment. */
const DRAWN = 1900, TILTED = 2250, CUT = 3500, DONE = 4900;
const LEAVE_MS = 1250;
/** Sizes the box goes through while it's dragged out: too wide, too flat, then just right. */
const PULLS = [[450, 0.02, 0.03], [1000, 1.16, 0.38], [1330, 1.2, 0.62], [DRAWN, 1, 1]] as const;
const HANDLES = [[0, 0], [50, 0], [100, 0], [100, 50], [100, 100], [50, 100], [0, 100], [0, 50]];

const smooth = (t: number) => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c); };
function sizeAt(t: number) {
  if (t <= PULLS[0][0]) return [PULLS[0][1], PULLS[0][2]];
  const next = PULLS.findIndex(([at]) => at > t);
  if (next < 0) return [1, 1];
  const [t0, w0, h0] = PULLS[next - 1], [t1, w1, h1] = PULLS[next];
  const k = smooth((t - t0) / (t1 - t0));
  return [w0 + (w1 - w0) * k, h0 + (h1 - h0) * k];
}

type Phase = "waiting" | "playing" | "leaving" | "closed";

/**
 * Plays each time the site is opened or refreshed. VOW is dragged out in a transform box, cut out of paper,
 * and becomes the logo as the lamp comes on over the desk.
 */
export function Intro({ children }: { children: ReactNode }) {
  const [phase, setPhase] = useState<Phase>("waiting");
  // Skipping has no finished word to fly, so it simply fades.
  const [flying, setFlying] = useState(false);
  const page = useRef<HTMLDivElement>(null);
  const word = useRef<HTMLDivElement>(null);
  const line = useRef<SVGPathElement>(null);
  const scissors = useRef<HTMLImageElement>(null);
  const readout = useRef<HTMLSpanElement>(null);
  const playing = phase === "playing";

  useLayoutEffect(() => setPhase(introSeen() ? "closed" : "playing"), []);

  useEffect(() => {
    const replay = () => {
      forgetIntro();
      scrollTo({ top: 0, behavior: "instant" });
      setFlying(false);
      setPhase("playing");
    };
    addEventListener(REPLAY_EVENT, replay);
    return () => removeEventListener(REPLAY_EVENT, replay);
  }, []);

  const leave = useCallback(() => setPhase("leaving"), []);

  useEffect(() => {
    if (!playing) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && leave();
    addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [playing, leave]);

  useEffect(() => {
    if (!playing) return;
    const box = word.current!, path = line.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      box.dataset.step = "cut";
      const timer = setTimeout(leave, 1200);
      return () => clearTimeout(timer);
    }
    const length = path.getTotalLength(), start = performance.now();
    let frame = requestAnimationFrame(function draw(now) {
      const t = now - start;
      const [w, h] = sizeAt(t);
      box.style.setProperty("--w", w.toFixed(4));
      box.style.setProperty("--h", h.toFixed(4));
      box.style.setProperty("--tilt", `${(-5 * smooth((t - DRAWN) / (TILTED - DRAWN))).toFixed(2)}deg`);
      readout.current!.textContent = `${Math.round(w * 1080)} × ${Math.round(h * 434)}`;
      box.dataset.step = t < 420 ? "wait" : t < TILTED ? "drag" : t < CUT ? "snip" : "cut";
      const along = smooth((t - TILTED) / (CUT - TILTED)) * length;
      path.style.strokeDasharray = `${along} ${length}`;
      const at = path.getPointAtLength(along), ahead = path.getPointAtLength(Math.min(length, along + 5)), behind = path.getPointAtLength(Math.max(0, along - 5));
      const turn = (Math.atan2(ahead.y - behind.y, ahead.x - behind.x) * 180) / Math.PI;
      scissors.current!.style.transform = `translate(${at.x / 100}em, ${at.y / 100}em) rotate(${(turn + 108).toFixed(1)}deg) scale(${(1 + 0.06 * Math.sin(t / 32)).toFixed(3)}, 1)`;
      if (t < DONE) return void (frame = requestAnimationFrame(draw));
      setFlying(true);
      leave();
    });
    return () => cancelAnimationFrame(frame);
  }, [playing, leave]);

  useEffect(() => {
    if (phase !== "leaving") return;
    const quick = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const logo = page.current?.querySelector<HTMLElement>(".brand .vow-mark");
    if (flying && !quick && logo && word.current) {
      const box = word.current, to = logo.getBoundingClientRect(), from = box.getBoundingClientRect();
      const scale = parseFloat(getComputedStyle(logo).fontSize) / parseFloat(getComputedStyle(box).fontSize);
      const x = to.x + to.width / 2 - (from.x + from.width / 2), y = to.y + to.height / 2 - (from.y + from.height / 2);
      box.animate([{ transform: "rotate(-5deg)" }, { transform: "scale(1.06) rotate(-3deg)", offset: 0.18 }, { transform: `translate(${x}px, ${y}px) scale(${scale})` }],
        { duration: LEAVE_MS, easing: "cubic-bezier(.6, 0, .15, 1)", fill: "forwards" });
    }
    page.current?.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
    const timer = setTimeout(() => { markIntroSeen(); setPhase("closed"); }, quick ? 0 : LEAVE_MS);
    return () => clearTimeout(timer);
  }, [phase, flying]);

  return (
    <>
      {phase !== "closed" && (
        <div className="intro" data-phase={phase} data-flying={flying || undefined} role="dialog" aria-modal="true" aria-label="Welcome to VOW">
          <div className="intro-mat mat" aria-hidden />
          <div ref={word} className="intro-word" aria-hidden>
            <PaperCut cut="vow" />
            <span className="intro-ink">VOW</span>
            <svg className="intro-line" viewBox={`-20 -20 ${CUTS.vow.width + 40} 140`} style={{ width: `${(CUTS.vow.width + 40) / 100}em` }}><path ref={line} d={CUTS.vow.d} /></svg>
            <span className="intro-box">
              {HANDLES.map(([x, y]) => <i key={`${x} ${y}`} style={{ left: `${x}%`, top: `${y}%` }} />)}
              <svg className="intro-cursor" viewBox="0 0 24 24"><path d="M3 2l7.5 19 2.6-8 8-2.6z" /></svg>
              <span ref={readout} className="intro-size" />
            </span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img ref={scissors} className="intro-scissors" src="/desk/scissors.webp" alt="" />
            <Glint className="glint-one" /><Glint className="glint-two" />
          </div>
          <p className="intro-tagline">A Space to Manifest</p>
          {phase !== "leaving" && <button type="button" className="intro-skip" onClick={leave}>Skip intro</button>}
        </div>
      )}
      <div ref={page} data-entering={phase === "leaving" || undefined} data-logo-arriving={(phase === "leaving" && flying) || undefined} inert={playing}>{children}</div>
    </>
  );
}

/** Light catching the edge of something. */
export function Glint({ className = "" }: { className?: string }) {
  return <svg className={`glint ${className}`} viewBox="0 0 100 100" aria-hidden><path d="M50 0C51 36 64 49 100 50 64 51 51 64 50 100 49 64 36 51 0 50 36 49 49 36 50 0Z" /></svg>;
}
