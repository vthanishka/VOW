"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { currentAccount } from "@/lib/use-account";
import { holdVow, LONGEST } from "@/lib/vows";

/** Space between the plane and the words it pulls. */
const ROPE = 74;

/** The routes, for a footer this big and an input at this height. */
function routes(w: number, h: number, inputY: number) {
  const p = (x: number, y: number) => `${(x * w).toFixed(1)} ${(y * h).toFixed(1)}`;
  // On a tall phone screen the words climb less, so they stay easy to read.
  const rise = Math.min(1, (0.8 * w) / h);
  const low = inputY / h, park = p(0.875, 0.2);
  return {
    // In from the left, once around the words, and up to where it waits.
    arrive: `M-90 ${(0.16 * h).toFixed(1)}C${p(0.12, 0.02)} ${p(0.2, 0.62)} ${p(0.44, 0.6)}S${p(0.72, 0.1)} ${p(0.56, 0.07)}S${p(0.43, 0.52)} ${p(0.62, 0.55)}S${p(0.8, 0.27)} ${park}`,
    // From there back round to the input.
    fetch: `M${park}C${p(0.97, 0.12)} ${p(0.94, -0.04)} ${p(0.76, 0.03)}S${p(0.12, 0.2)} ${p(0.1, low - 0.16)}S${p(0.2, low)} ${p(0.32, low)}`,
    // Then away with the words, always from left to right so they can be read: off to the side,
    away: `M${p(0.32, low)}C${p(0.55, low + 0.01 * rise)} ${p(0.75, low)} ${p(0.88, low - 0.07 * rise)}S${p(1, low - 0.13 * rise)} ${p(1.1, low - 0.17 * rise)}l${3 * w + 900} 0`,
    // and once more across the whole sky.
    across: `M-90 ${((0.4 + 0.2 * rise) * h).toFixed(1)}C${p(0.18, 0.4 + 0.28 * rise)} ${p(0.3, 0.4)} ${p(0.5, 0.4)}S${p(0.82, 0.4 + 0.06 * rise)} ${p(1.04, 0.4 - 0.2 * rise)}l${3 * w + 900} 0`,
  };
}

const Plane = () => (
  <g className="plane">
    <path d="M52 0-46-31-24-3Z" fill="#fff" />
    <path d="M52 0-24-3-30 21Z" fill="#9fb0d4" />
    <path d="M52 0-15 5-30 21Z" fill="#c9d5ee" />
    <path d="M52 0-15 5 2 31Z" fill="#eef3ff" />
  </g>
);

/**
 * The end of the home page. Scrolling flies a paper plane around the question. Answer it, and the plane
 * comes to pick the words up and pulls them across the sky. The words aren't kept anywhere.
 */
export function Finale({ children }: { children: ReactNode }) {
  const footer = useRef<HTMLElement>(null);
  const [sent, setSent] = useState(false);
  /** Whether this browser could hold on to it. */
  const [kept, setKept] = useState(false);
  const [flying, setFlying] = useState(false);
  const busy = useRef(false);
  const fly = useRef<(words: string) => void>(() => {});

  useEffect(() => {
    const el = footer.current!, find = <T extends Element>(s: string) => el.querySelector<T>(s)!;
    const planes = [...el.querySelectorAll<SVGGElement>(".plane-at")], lines = [...el.querySelectorAll<SVGTextPathElement>(".sky-words textPath")];
    const path = { arrive: find<SVGPathElement>("#sky-arrive"), fetch: find<SVGPathElement>("#sky-fetch"), away: find<SVGPathElement>("#sky-away"), across: find<SVGPathElement>("#sky-across") };
    const trail = find<SVGPathElement>(".sky-trail"), form = find<HTMLFormElement>(".vow-form");
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0, target = 0, at = 0, alive = true;

    /** Puts the plane somewhere along a route, pointing where it's going. It passes behind the words on the way up. */
    const place = (route: SVGPathElement, share: number, length = route.getTotalLength(), inFront = false) => {
      const here = length * share, a = route.getPointAtLength(Math.max(0, here - 3)), b = route.getPointAtLength(Math.min(length, here + 3));
      const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
      const size = Math.max(0.62, Math.min(1.25, el.clientWidth / 1250));
      const behind = !inFront && (angle < -25 || angle > 155);
      planes.forEach((plane, i) => {
        plane.setAttribute("transform", `translate(${((a.x + b.x) / 2).toFixed(1)} ${((a.y + b.y) / 2).toFixed(1)}) rotate(${angle.toFixed(1)}) scale(${size.toFixed(2)})`);
        plane.style.visibility = (i === 0) === behind ? "visible" : "hidden";
      });
    };
    const arriving = (share: number) => {
      place(path.arrive, share);
      trail.style.strokeDashoffset = String(1 - Math.max(0, share - 0.035));
    };
    const step = () => {
      frame = 0;
      if (busy.current) return;
      at += (target - at) * 0.1;
      if (Math.abs(target - at) < 0.001) at = target;
      arriving(at);
      if (at !== target) frame = requestAnimationFrame(step);
    };
    const onScroll = () => {
      const box = el.getBoundingClientRect();
      if (!trail.hasAttribute("d") || box.top > innerHeight) return;
      target = calm ? 1 : Math.max(0, Math.min(1, (innerHeight - box.top - innerHeight * 0.3) / (box.height - innerHeight * 0.32)));
      frame ||= requestAnimationFrame(step);
    };
    const measure = () => {
      const w = el.clientWidth, h = el.clientHeight, y = form.getBoundingClientRect().top - el.getBoundingClientRect().top + form.offsetHeight / 2;
      // Not laid out yet. This runs again once it is.
      if (!w || !h) return;
      el.querySelectorAll(".sky").forEach((sky) => sky.setAttribute("viewBox", `0 0 ${w} ${h}`));
      for (const [name, d] of Object.entries(routes(w, h, y))) path[name as keyof typeof path].setAttribute("d", d);
      trail.setAttribute("d", path.arrive.getAttribute("d")!);
      if (!busy.current) arriving(at);
      onScroll();
    };
    /** Runs one part of a flight. */
    const during = (ms: number, show: (share: number) => void) => new Promise<void>((done) => {
      const from = performance.now();
      const tick = (now: number) => {
        if (!alive) return;
        const share = Math.min(1, Math.max(0, now - from) / ms);
        show(share);
        if (share < 1) requestAnimationFrame(tick); else done();
      };
      requestAnimationFrame(tick);
    });

    fly.current = async (vow) => {
      if (calm) return setSent(true);
      busy.current = true;
      setFlying(true);
      trail.style.opacity = "0";
      await during(1150, (s) => place(path.fetch, s * s * (3 - 2 * s)));
      lines.forEach((line) => { line.textContent = vow; });
      const long = lines[0].getComputedTextLength();
      setSent(true);
      for (const name of ["away", "across"] as const) {
        const route = path[name], length = route.getTotalLength();
        // As far as it takes for the last word to be out of sight.
        const seen = length - 3 * el.clientWidth - 900 + ROPE + long + 90;
        lines.forEach((line) => line.setAttribute("href", `#sky-${name}`));
        await during(900 + seen * 1.25, (s) => {
          const gone = seen * (name === "away" ? s * s * (1.6 - 0.6 * s) : s);
          place(route, gone / length, length, true);
          lines.forEach((line) => line.setAttribute("startOffset", String(gone - ROPE - long)));
        });
      }
      lines.forEach((line) => { line.textContent = ""; });
      trail.style.strokeDashoffset = "1";
      trail.style.opacity = "";
      // And back again, for the next one.
      await during(2600, (s) => arriving(1 - (1 - s) ** 2));
      at = 1;
      busy.current = false;
      setFlying(false);
      onScroll();
    };

    const sizes = new ResizeObserver(measure);
    sizes.observe(el);
    measure();
    addEventListener("scroll", onScroll, { passive: true });
    return () => { alive = false; cancelAnimationFrame(frame); sizes.disconnect(); removeEventListener("scroll", onScroll); };
  }, []);

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget, vow = String(new FormData(form).get("vow") ?? "").trim();
    if (!vow || busy.current) return;
    form.reset();
    // The library isn't opened here, so it waits until someone is inside.
    const account = currentAccount();
    setKept(holdVow(localStorage, vow, account.status === "signed-in" ? account.id : null));
    (document.activeElement as HTMLElement | null)?.blur();
    fly.current(vow);
  }

  return (
    <footer ref={footer} className="finale">
      <svg className="sky sky-behind" aria-hidden>
        <defs><path id="sky-arrive" /><path id="sky-fetch" /><path id="sky-away" /><path id="sky-across" />
          <mask id="sky-flown" maskUnits="userSpaceOnUse" x="-100" y="-100" width="5000" height="5000"><path className="sky-trail" pathLength="1" /></mask>
        </defs>
        <use href="#sky-arrive" className="sky-dashes" mask="url(#sky-flown)" />
        <g className="plane-at"><Plane /></g>
      </svg>
      <h2>So, what’s <em>your vow?</em></h2>
      <svg className="sky sky-front" aria-hidden>
        <text className="sky-words sky-edge" dy="9"><textPath href="#sky-away" /></text>
        <text className="sky-words" dy="9"><textPath href="#sky-away" /></text>
        <g className="plane-at"><Plane /></g>
      </svg>
      <div className="vow-answer">
        <form className="vow-form" onSubmit={send}>
          <input name="vow" aria-label="Your vow" placeholder="this year, I will…" maxLength={LONGEST} autoComplete="off" />
          <button type="submit" className="primary" disabled={flying}>Let it fly <ArrowRight size={18} aria-hidden /></button>
        </form>
        <p role="status">{sent ? kept ? <>It’s out there now, and <Link href="/yearbook">in your Yearbook</Link> once you’re logged in.</> : <>It’s out there now. To keep it, <Link href="/boards">put it on a board</Link>.</> : "Write it down and watch it go."}</p>
      </div>
      {children}
    </footer>
  );
}
