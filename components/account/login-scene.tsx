"use client";

import { useEffect, useRef, useState, type FocusEvent, type ReactNode } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { Dreamer, type Gaze } from "@/components/account/dreamer";
import { useAccount } from "@/lib/use-account";
import "./account.css";

/** One sheet of paper with the girl and the form on it. She stays put while the form beside her changes. */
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
      <div className="login-sheet">
        <div className="login-girl"><Dreamer gaze={gaze} /></div>
        <main onFocus={onFocus} onBlur={onBlur}>
          <BrandLogo />
          {children}
        </main>
      </div>
    </div>
  );
}
