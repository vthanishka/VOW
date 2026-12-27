"use client";

/** Small celebrations, shared by the whole site. They draw over the page, clean up after themselves, and stay still for people who prefer less motion. */

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const COLORS = ["#8e1230", "#b4cdf6", "#ffa9cb", "#ffdf6b", "#ffffff"];
const HEART = "M50 88C18 62 6 46 6 29 6 15 17 6 29 6c9 0 17 5 21 13C54 11 62 6 71 6c12 0 23 9 23 23 0 17-12 33-44 59z";

/** Over an open dialog too: those sit in a layer of their own, so the pieces must be inside it. */
const host = () => [...document.querySelectorAll<HTMLDialogElement>("dialog[open]")].at(-1) ?? document.body;

function piece(x: number, y: number, size: number, inside: string) {
  const el = document.createElement("span");
  el.setAttribute("aria-hidden", "true");
  el.style.cssText = `position:fixed;z-index:99;left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px;pointer-events:none`;
  el.innerHTML = inside;
  host().append(el);
  return el;
}
const heart = (color: string) => `<svg viewBox="0 0 100 94" width="100%" height="100%"><path d="${HEART}" fill="${color}" stroke="#fff" stroke-width="5"/></svg>`;
const finish = (el: HTMLElement, animation: Animation) => { animation.onfinish = animation.oncancel = () => el.remove(); };

/** One big heart, for double-tapping a photo. */
export function heartPop(x: number, y: number, size = 120) {
  if (calm()) return;
  const el = piece(x, y, size, heart("#8e1230"));
  finish(el, el.animate([{ scale: 0, rotate: "-14deg" }, { scale: 1.15, rotate: "5deg", offset: 0.25 }, { scale: 1, rotate: "0deg", offset: 0.4 }, { scale: 1, opacity: 1, offset: 0.7 }, { scale: 1.1, translate: "0 -50px", opacity: 0 }], { duration: 950, easing: "ease-out" }));
}

/** A few small hearts floating up from a button. */
export function littleHearts(from: Element, count = 5) {
  if (calm()) return;
  const box = from.getBoundingClientRect(), x = box.left + box.width / 2, y = box.top + box.height / 2;
  for (let i = 0; i < count; i++) {
    const el = piece(x, y, 13 + Math.random() * 9, heart(COLORS[i % 3 === 1 ? 2 : 0]));
    finish(el, el.animate([{ scale: 0.4, opacity: 1 }, { scale: 1, opacity: 1, offset: 0.3 }, { translate: `${(Math.random() - 0.5) * 80}px ${-50 - Math.random() * 45}px`, rotate: `${(Math.random() - 0.5) * 60}deg`, opacity: 0 }], { duration: 750 + Math.random() * 450, easing: "cubic-bezier(.2,.7,.3,1)" }));
  }
}

/** Paper confetti, for the big moments. */
export function confetti(x = innerWidth / 2, y = innerHeight * 0.4, count = 70) {
  if (calm()) return;
  for (let i = 0; i < count; i++) {
    const size = 7 + Math.random() * 9, color = COLORS[i % COLORS.length];
    const el = piece(x, y, size, i % 6 === 0 ? heart(color) : `<i style="display:block;width:100%;height:${i % 3 ? 100 : 45}%;border-radius:${i % 4 ? 2 : 50}%;background:${color}"></i>`);
    const angle = Math.random() * Math.PI * 2, far = 120 + Math.random() * 260, dx = Math.cos(angle) * far, dy = Math.sin(angle) * far * 0.75 - 90;
    finish(el, el.animate([{ translate: "0 0", rotate: "0deg", opacity: 1 }, { translate: `${dx}px ${dy}px`, rotate: `${Math.random() * 540}deg`, opacity: 1, offset: 0.35, easing: "ease-in" }, { translate: `${dx * 1.2}px ${dy + 420}px`, rotate: `${Math.random() * 1100}deg`, opacity: 0 }], { duration: 1700 + Math.random() * 900, easing: "cubic-bezier(.1,.8,.4,1)" }));
  }
}
