"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type FocusEvent, type ReactNode } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { Dreamer, type Gaze } from "@/components/account/dreamer";
import { stickerPath } from "@/lib/stickers";
import { useAccount } from "@/lib/use-account";
import ribbon from "@/public/brand/ribbon-wave.webp";
import ocean from "@/public/photos/ocean.jpg";
import paris from "@/public/photos/paris.jpg";
import "./account.css";

const Doodle = ({ sticker, className }: { sticker: string; className: string }) => (
  <svg className={`doodle ${className}`} viewBox="0 0 100 100" aria-hidden><path d={stickerPath(sticker)} /></svg>
);

/** The page around logging in and signing up. The girl stays put while the form beside her changes. */
export function LoginScene({ children }: { children: ReactNode }) {
  const [gaze, setGaze] = useState<Gaze>("rest");
  const { status } = useAccount();
  const wasOut = useRef(false);
  const settle = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    if (status === "signed-out") wasOut.current = true;
    if (status === "signed-in" && wasOut.current) setGaze("happy");
  }, [status]);
  useEffect(() => () => clearTimeout(settle.current), []);

  function onFocus(event: FocusEvent) {
    const field = event.target;
    if (!(field instanceof HTMLInputElement)) return;
    clearTimeout(settle.current);
    // She looks away while you type anything secret.
    setGaze(field.autocomplete.endsWith("password") ? "away" : "form");
  }
  function onBlur() {
    clearTimeout(settle.current);
    // Moving between two boxes shouldn't make her eyes jump back in between.
    settle.current = setTimeout(() => setGaze((now) => (now === "happy" ? now : "rest")), 250);
  }

  return (
    <div className="login-page">
      <section className="login-art" aria-label="VOW">
        <figure className="login-quote">
          <blockquote>Somewhere between dreaming and becoming.</blockquote>
          <svg viewBox="0 0 260 24" aria-hidden><path d="M4 14C44 5 78 20 118 11S196 4 226 13M238 3l3 7 7 1-6 5 2 7-6-4-6 4 2-7-6-5 7-1z" /></svg>
        </figure>
        <div className="login-scraps" aria-hidden>
          <Image className="scrap-ribbon" src={ribbon} alt="" sizes="45vw" />
          <span className="scrap scrap-one"><Image src={ocean} alt="" sizes="180px" /></span>
          <span className="scrap scrap-two"><Image src={paris} alt="" sizes="180px" /></span>
          <svg width="0" height="0"><defs><linearGradient id="satin" x1="0" x2="1" y1="0" y2=".6"><stop stopColor="#c98f99" /><stop offset=".3" stopColor="#f2d5d9" /><stop offset=".55" stopColor="#d9aeb5" /><stop offset=".8" stopColor="#f6e3e5" /><stop offset="1" stopColor="#c48c96" /></linearGradient></defs></svg>
          <Doodle sticker="bow" className="doodle-bow" />
          <Doodle sticker="star" className="doodle-star" />
          <Doodle sticker="star" className="doodle-star small" />
        </div>
        <div className="login-girl"><Dreamer gaze={gaze} /></div>
      </section>
      <main onFocus={onFocus} onBlur={onBlur}>
        <BrandLogo />
        {children}
      </main>
    </div>
  );
}
