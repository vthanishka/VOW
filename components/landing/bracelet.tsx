"use client";

import { useEffect, useRef } from "react";

type Bead = { kind: "pearl" | "small" | "silver" | "letter" | "heart"; letter?: string };
const WIDTH: Record<Bead["kind"], number> = { pearl: 46, small: 30, silver: 13, letter: 66, heart: 84 };
const letters = (word: string): Bead[] => [...word].map((letter) => ({ kind: "letter", letter }));
const of = (...kinds: Bead["kind"][]): Bead[] => kinds.map((kind) => ({ kind }));
const YOURS = [...of("small", "pearl", "silver"), ...letters("SAME"), ...of("silver", "pearl")];
const THEIRS = [...of("pearl", "silver"), ...letters("DREAM"), ...of("silver", "pearl", "small")];
const BEADS = [...YOURS, ...of("heart"), ...THEIRS];
const HEART = YOURS.length;

/** The drawing's own units. The thread hangs between its two sides. */
const W = 1500, H = 400, TOP = 92, SAG = 150;
const total = BEADS.reduce((sum, { kind }) => sum + WIDTH[kind], 0);
/** Where each bead ends up along the thread. */
const REST = BEADS.map(({ kind }, i) => (W - total) / 2 + BEADS.slice(0, i).reduce((sum, b) => sum + WIDTH[b.kind], 0) + WIDTH[kind] / 2);

/** A friendship bracelet: one friend's beads come from the left, the other's from the right, and together they say something. */
export function Bracelet() {
  const picture = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = picture.current!, sheet = svg.closest<HTMLElement>(".meet")!, track = sheet.parentElement!, thread = svg.querySelectorAll<SVGPathElement>(".thread"), beads = svg.querySelectorAll<SVGGElement>(".bead");
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0, target = 1, at = calm ? 1 : 0, swing = 0, speed = 0, joined = calm, lastY: number | null = null;

    const draw = () => {
      const deep = SAG + swing;
      const y = (x: number) => TOP + deep * 4 * (x / W) * (1 - x / W);
      thread.forEach((t) => t.setAttribute("d", `M0 ${TOP}Q${W / 2} ${TOP + deep * 2} ${W} ${TOP}`));
      beads.forEach((bead, i) => {
        // The beads nearest the heart go first, so nothing passes through anything.
        const order = Math.abs(i - HEART) / 10;
        const near = Math.max(0, Math.min(1, at * 1.9 - order * 0.9)), eased = 1 - (1 - near) ** 3;
        const x = REST[i] + (i === HEART ? 0 : (i < HEART ? -1 : 1) * (1 - eased) * 1050);
        const lean = Math.atan((deep * 4 * (1 - (2 * x) / W)) / W) * 57.3;
        const grow = i === HEART ? Math.max(0, Math.min(1, at * 4)) : 1;
        bead.setAttribute("transform", `translate(${x.toFixed(1)} ${y(x).toFixed(1)}) rotate(${lean.toFixed(2)}) scale(${grow})`);
      });
    };
    const step = () => {
      frame = 0;
      at += (target - at) * 0.14;
      if (Math.abs(target - at) < 0.002) at = target;
      speed = (speed - swing * 0.09) * 0.93;
      swing += speed;
      // They meet with a little bounce.
      if (!joined && at > 0.97) { joined = true; speed += 9; svg.dataset.joined = ""; }
      if (joined && at < 0.8) { joined = false; delete svg.dataset.joined; }
      draw();
      if (at !== target || Math.abs(speed) + Math.abs(swing) > 0.05) frame = requestAnimationFrame(step);
    };
    const wake = () => { frame ||= requestAnimationFrame(step); };
    const onScroll = () => {
      const box = svg.getBoundingClientRect();
      if (box.top > innerHeight * 1.2 || box.bottom < 0) return;
      const rise = 1 - track.getBoundingClientRect().top / innerHeight;
      // While the sheet rises the beads set off; once it holds still they finish. Where it can't hold still, they meet as they come into view.
      const share = getComputedStyle(sheet).position === "sticky"
        ? Math.min(1, rise) * 0.4 + Math.max(0, rise - 1) * 1.4
        : (innerHeight * 0.98 - box.top - box.height * 0.3) / (innerHeight * 0.42);
      target = calm ? 1 : Math.max(0, Math.min(1, share));
      wake();
    };
    /** Crossing the thread with the mouse plucks it. */
    const pluck = (event: PointerEvent) => {
      if (calm) return;
      const box = svg.getBoundingClientRect(), scale = W / box.width, x = (event.clientX - box.left) * scale;
      const above = (event.clientY - box.top) * scale - (TOP + SAG * 4 * (x / W) * (1 - x / W));
      if (lastY !== null && Math.sign(above) !== Math.sign(lastY)) { speed += Math.max(-16, Math.min(16, (above - lastY) * 0.35)); wake(); }
      lastY = above;
    };
    const leave = () => { lastY = null; };
    if (calm) svg.dataset.joined = "";
    draw();
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    svg.addEventListener("pointermove", pluck);
    svg.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      svg.removeEventListener("pointermove", pluck);
      svg.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <svg ref={picture} className="bracelet" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="A friendship bracelet that says same dream">
      <defs>
        <radialGradient id="bead-blue" cx=".36" cy=".3" r=".8"><stop offset="0" stopColor="#fff" /><stop offset=".25" stopColor="#d5e3ff" /><stop offset=".7" stopColor="#8fb1ee" /><stop offset="1" stopColor="#5877b8" /></radialGradient>
        <radialGradient id="bead-pink" cx=".36" cy=".3" r=".8"><stop offset="0" stopColor="#fff" /><stop offset=".25" stopColor="#ffe3ea" /><stop offset=".7" stopColor="#eda6b8" /><stop offset="1" stopColor="#b5617a" /></radialGradient>
        <linearGradient id="bead-silver" x2="0" y2="1"><stop offset="0" stopColor="#8b8f9c" /><stop offset=".3" stopColor="#fff" /><stop offset=".6" stopColor="#b4b8c5" /><stop offset="1" stopColor="#5d606c" /></linearGradient>
        <linearGradient id="bead-white" x2=".25" y2="1"><stop offset="0" stopColor="#fff" /><stop offset=".6" stopColor="#f3f4fa" /><stop offset="1" stopColor="#c3c7d8" /></linearGradient>
        <radialGradient id="bead-heart" cx=".34" cy=".26" r=".9"><stop offset="0" stopColor="#ff9db2" /><stop offset=".3" stopColor="#d92a52" /><stop offset=".75" stopColor="#a3123a" /><stop offset="1" stopColor="#5e0820" /></radialGradient>
        <radialGradient id="bead-shade"><stop offset=".3" stopColor="#120107" stopOpacity=".6" /><stop offset="1" stopColor="#120107" stopOpacity="0" /></radialGradient>
      </defs>
      <path className="thread thread-shade" /><path className="thread" />
      {BEADS.map(({ kind, letter }, i) => {
        const w = WIDTH[kind], r = w / 2 - 0.5;
        return (
          <g key={i} className="bead">
            <ellipse cx="5" cy={kind === "silver" ? 18 : r * 0.75} rx={r * 1.25} ry={kind === "silver" ? 22 : r * 0.95} fill="url(#bead-shade)" />
            <g className={`bead-body bead-${kind}`}>
              {kind === "letter" && <><rect x={-r} y={-r} width={r * 2} height={r * 2} rx="13" fill="url(#bead-white)" /><rect x={-r + 5} y={-r + 4} width={r * 2 - 10} height={r * 2 - 11} rx="10" fill="#fff" /><text y="15" textAnchor="middle">{letter}</text></>}
              {kind === "silver" && <rect x={-r} y="-19" width={r * 2} height="38" rx="5.5" fill="url(#bead-silver)" />}
              {(kind === "pearl" || kind === "small") && <><circle r={r} fill={`url(#bead-${i < HEART ? "blue" : "pink"})`} /><ellipse cx={-r * 0.34} cy={-r * 0.45} rx={r * 0.26} ry={r * 0.16} fill="#fff" transform={`rotate(-35 ${-r * 0.34} ${-r * 0.45})`} /></>}
              {kind === "heart" && <><path d="M0 40C-18 24-42 8-42-13-42-30-30-39-19-39-10-39-3-34 0-27 3-34 10-39 19-39 30-39 42-30 42-13 42 8 18 24 0 40Z" fill="url(#bead-heart)" /><path d="M-31-15C-31-24-25-30-18-30" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".85" /></>}
            </g>
          </g>
        );
      })}
    </svg>
  );
}
