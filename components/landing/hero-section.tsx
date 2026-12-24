"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { RotateCcw } from "lucide-react";
import { Desk } from "@/components/landing/desk";
import { LandingSearch } from "@/components/landing/landing-search";
import { Movable } from "@/components/landing/movable";

/** A scrapbooker's desk at night: the headline is cut out of paper, and what's typed in the search is written in the journal. */
export function HeroSection() {
  const hero = useRef<HTMLElement>(null);
  const [dream, setDream] = useState("");
  const [touched, setTouched] = useState(false);
  // Changing this puts the words back how they were.
  const [round, setRound] = useState(0);
  const onTouched = () => setTouched(true);

  useEffect(() => {
    // The menu turns white once the desk has gone.
    const watcher = new IntersectionObserver(([entry]) => { hero.current?.toggleAttribute("data-gone", !entry.isIntersecting); }, { rootMargin: "-90px 0px 0px" });
    watcher.observe(hero.current!);
    return () => watcher.disconnect();
  }, []);

  function drift(event: PointerEvent) {
    if (event.pointerType !== "mouse" || event.buttons) return;
    hero.current!.style.setProperty("--mx", (event.clientX / innerWidth - 0.5).toFixed(3));
    hero.current!.style.setProperty("--my", (event.clientY / innerHeight - 0.5).toFixed(3));
  }

  /** Light catches wherever the bare mat is tapped. */
  function sparkle(event: PointerEvent) {
    if (!(event.target as Element).matches(".hero, .hero-copy, .desk")) return;
    const glint = document.createElement("span"), box = hero.current!.getBoundingClientRect();
    glint.className = "tap-glint";
    glint.style.left = `${event.clientX - box.left}px`;
    glint.style.top = `${event.clientY - box.top}px`;
    glint.addEventListener("animationend", () => glint.remove());
    hero.current!.append(glint);
  }

  return (
    <section ref={hero} className="hero" onPointerMove={drift} onPointerDown={sparkle}>
      <div className="hero-mat mat" aria-hidden />
      <Desk dream={dream} />
      <div className="hero-copy">
        <h1 tabIndex={-1} key={round}>
          <Movable cut="dreams" tilt={-4} onTouched={onTouched}><em>Your dreams</em></Movable>{" "}
          <span className="hero-strip">deserve a space of</span>{" "}
          <Movable cut="own" tilt={2.5} paper="blue" onTouched={onTouched}><em>their own.</em></Movable>
        </h1>
        <p>Collect the things that inspire you, build the worlds you imagine, and keep the memories of everything you become.</p>
        <LandingSearch onText={setDream} />
        <div className="hero-actions">
          <Link href="/discover" className="solid-link">Start Exploring</Link>
          <a href="#how" className="text-link">How it works</a>
          <div className="hero-note">
            {touched
              ? <button type="button" className="hero-reset" onClick={() => { setRound(round + 1); setTouched(false); }}><RotateCcw size={15} aria-hidden /> Put it all back</button>
              : <span className="hero-hint">type a dream, watch the journal</span>}
          </div>
        </div>
      </div>
    </section>
  );
}
