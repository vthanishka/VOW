"use client";

import { REPLAY_EVENT } from "@/lib/ribbon/intro-seen";

export function ReplayIntro() {
  return <button type="button" onClick={() => dispatchEvent(new Event(REPLAY_EVENT))}>Replay intro</button>;
}
