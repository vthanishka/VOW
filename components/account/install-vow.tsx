"use client";

import { Smartphone } from "lucide-react";
import { install, useInstall } from "@/lib/install";

/** How to keep VOW on a home screen, in the words of the phone or computer someone is holding. */
export function InstallVow() {
  const how = useInstall();
  if (how === "installed") return null;
  return (
    <section className="install-vow" aria-labelledby="install-vow">
      <h2 id="install-vow">Keep VOW on your home screen</h2>
      {how === "ready" && <><p>It opens like an app, with one tap.</p><button type="button" onClick={() => void install()}><Smartphone size={16} aria-hidden /> Add VOW</button></>}
      {how === "iphone" && <p>In Safari, tap Share, then “Add to Home Screen”. It opens like an app, with one tap.</p>}
      {how === "menu" && <p>On your phone, open VOW in Chrome or Safari and choose “Add to Home screen” from the menu. It opens like an app, with one tap.</p>}
    </section>
  );
}
