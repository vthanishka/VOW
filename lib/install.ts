"use client";

import { useSyncExternalStore } from "react";

/** Chrome and Edge offer to put a site on the home screen once, early on, so the offer is kept until someone wants it. */
type Offer = Event & { prompt: () => Promise<unknown>; userChoice: Promise<{ outcome: string }> };
let offer: Offer | null = null, installed = false;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((l) => l());

if (typeof window !== "undefined") {
  addEventListener("beforeinstallprompt", (event) => { event.preventDefault(); offer = event as Offer; tell(); });
  addEventListener("appinstalled", () => { offer = null; installed = true; tell(); });
}

export type Install = "ready" | "iphone" | "installed" | "menu";
function now(): Install {
  if (installed || matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone) return "installed";
  if (offer) return "ready";
  // An iPad says it's a Mac, but Macs have no touch screen.
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) ? "iphone" : "menu";
}
export const useInstall = () => useSyncExternalStore((l) => { listeners.add(l); return () => void listeners.delete(l); }, now, () => "installed" as Install);
export async function install() {
  const mine = offer;
  if (!mine) return;
  await mine.prompt();
  await mine.userChoice.catch(() => {});
  offer = null;
  tell();
}
