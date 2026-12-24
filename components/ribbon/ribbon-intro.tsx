"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { RibbonWordmark } from "@/components/ribbon/ribbon-wordmark";
import { unitFor } from "@/lib/ribbon/renderer";
import { forgetIntro, introSeen, markIntroSeen, REPLAY_EVENT } from "@/lib/ribbon/intro-seen";
import "./ribbon-intro.css";

/** How long the finished word stays before it becomes the logo. */
const HOLD_MS = 1500;
const LEAVE_MS = 1300;

/** Moves the ribbon from the middle of the screen exactly onto the logo picture. */
function flyToLogo(stage: HTMLElement | null, logo: HTMLElement | null | undefined) {
  if (!stage || !logo) return;
  const from = stage.getBoundingClientRect(), to = logo.getBoundingClientRect();
  // The logo file was drawn by the same rule, so matching the units matches the letters.
  const scale = unitFor(to.width, to.height) / unitFor(from.width, from.height);
  const x = to.x + to.width / 2 - (from.x + from.width / 2), y = to.y + to.height / 2 - (from.y + from.height / 2);
  stage.animate([{ transform: "none" }, { transform: `translate(${x}px, ${y}px) scale(${scale})` }], {
    duration: LEAVE_MS, easing: "cubic-bezier(.65, 0, .2, 1)", fill: "forwards",
  });
}

type Phase = "waiting" | "playing" | "formed" | "leaving" | "closed";

/** Plays the opening each time the site is opened or refreshed. The ribbon writes VOW, then becomes the logo. */
export function RibbonIntro({ children }: { children: ReactNode }) {
  const [phase, setPhase] = useState<Phase>("waiting");
  const pageRef = useRef<HTMLDivElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  // Skipping halfway has no finished word to fly, so it simply fades.
  const [flying, setFlying] = useState(false);
  const showing = phase === "playing" || phase === "formed";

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

  const formed = useCallback(() => setPhase((p) => (p === "playing" ? "formed" : p)), []);
  const leave = useCallback(() => setPhase("leaving"), []);

  useEffect(() => {
    if (phase !== "formed") return;
    const timer = setTimeout(() => {
      setFlying(true);
      leave();
    }, HOLD_MS);
    return () => clearTimeout(timer);
  }, [phase, leave]);

  useEffect(() => {
    if (!showing) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && leave();
    addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [showing, leave]);

  useEffect(() => {
    if (phase !== "leaving") return;
    const quick = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (flying && !quick) {
      flyToLogo(introRef.current?.querySelector<HTMLElement>(".ribbon-stage") ?? null, pageRef.current?.querySelector<HTMLElement>(".brand img"));
    }
    pageRef.current?.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
    const timer = setTimeout(() => {
      markIntroSeen();
      setPhase("closed");
    }, quick ? 0 : LEAVE_MS);
    return () => clearTimeout(timer);
  }, [phase, flying]);

  return (
    <>
      {phase !== "closed" && (
        <div ref={introRef} className="intro" data-phase={phase} data-flying={flying || undefined} role="dialog" aria-modal="true" aria-label="Welcome to VOW">
          <div className="intro-light" aria-hidden />
          {phase !== "waiting" && <RibbonWordmark onFormed={formed} />}
          <div className="intro-words">
            <p className="intro-tagline">A Space to Manifest</p>
          </div>
          {phase !== "leaving" && <button type="button" className="intro-skip" onClick={leave}>Skip intro</button>}
        </div>
      )}
      <div ref={pageRef} data-entering={phase === "leaving" || undefined} data-logo-arriving={(phase === "leaving" && flying) || undefined} inert={showing}>{children}</div>
    </>
  );
}
