"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { RibbonWordmark } from "@/components/ribbon/ribbon-wordmark";
import { forgetIntroForNow, introSeen, markIntroSeen, REPLAY_EVENT } from "@/lib/ribbon/intro-seen";
import "./ribbon-intro.css";

const LEAVE_MS = 1100;

type Phase = "waiting" | "playing" | "formed" | "leaving" | "closed";

/** Plays the opening over the page the first time someone visits, then gets out of the way. */
export function RibbonIntro({ children }: { children: ReactNode }) {
  const [phase, setPhase] = useState<Phase>("waiting");
  const pageRef = useRef<HTMLDivElement>(null);
  const showing = phase === "playing" || phase === "formed";

  useLayoutEffect(() => setPhase(introSeen() ? "closed" : "playing"), []);

  useEffect(() => {
    const replay = () => {
      forgetIntroForNow();
      scrollTo({ top: 0, behavior: "instant" });
      setPhase("playing");
    };
    addEventListener(REPLAY_EVENT, replay);
    return () => removeEventListener(REPLAY_EVENT, replay);
  }, []);

  const formed = useCallback(() => setPhase((p) => (p === "playing" ? "formed" : p)), []);
  const leave = useCallback(() => setPhase("leaving"), []);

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
    pageRef.current?.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
    const timer = setTimeout(() => {
      markIntroSeen();
      setPhase("closed");
    }, quick ? 0 : LEAVE_MS);
    return () => clearTimeout(timer);
  }, [phase]);

  return (
    <>
      {phase !== "closed" && (
        <div className="intro" data-phase={phase} role="dialog" aria-modal="true" aria-label="Welcome to VOW">
          <div className="intro-light" aria-hidden />
          {phase !== "waiting" && <RibbonWordmark onFormed={formed} />}
          <div className="intro-words">
            <p className="intro-tagline">A Space to Manifest</p>
            {/* Not reachable until the ribbon has finished. */}
            <button type="button" className="intro-enter" disabled={phase !== "formed"} onClick={leave}>Enter</button>
          </div>
          {(phase === "waiting" || phase === "playing") && <button type="button" className="intro-skip" onClick={leave}>Skip intro</button>}
        </div>
      )}
      <div ref={pageRef} data-entering={phase === "leaving" || undefined} inert={showing}>{children}</div>
    </>
  );
}
