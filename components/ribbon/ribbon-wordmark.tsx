"use client";

import { useEffect, useRef, useState } from "react";
import { createRibbon } from "@/lib/ribbon/renderer";
import { FORMED_AT } from "@/lib/ribbon/shape";

/** The satin ribbon that becomes the word VOW. Calls onFormed once the word is complete. */
export function RibbonWordmark({ onFormed }: { onFormed: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [picture, setPicture] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ribbon = createRibbon(canvas);
    if (!ribbon) {
      setPicture(true);
      onFormed();
      return;
    }
    const usePicture = () => {
      setPicture(true);
      onFormed();
    };
    canvas.addEventListener("webglcontextlost", usePicture);

    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let sharpness = Math.min(devicePixelRatio, 2);
    let frame = 0, last = 0, time = 0, formed = false, slowFrames = 0;

    const resize = () => {
      const { width, height } = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(width * sharpness));
      canvas.height = Math.max(1, Math.round(height * sharpness));
      ribbon.draw(time, still);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const step = (now: number) => {
      const passed = last ? (now - last) / 1000 : 0;
      last = now;
      // A pause, such as switching tabs, must not make the ribbon jump.
      time += Math.min(passed, 0.1);
      // On slower computers, trade a little sharpness for smooth movement.
      slowFrames = passed > 0.03 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
      if (slowFrames > 12 && sharpness > 0.75) {
        sharpness = Math.max(0.75, sharpness * 0.75);
        slowFrames = 0;
        resize();
      } else {
        ribbon.draw(time);
      }
      if (!formed && time >= FORMED_AT) {
        formed = true;
        onFormed();
      }
      frame = requestAnimationFrame(step);
    };
    if (still) onFormed();
    else frame = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener("webglcontextlost", usePicture);
      ribbon.dispose();
    };
  }, [onFormed]);

  return (
    <div className="ribbon-stage" role="img" aria-label="The word VOW, formed by a chocolate satin ribbon">
      {picture ? <img src="/brand/vow-ribbon.webp" alt="" /> : <canvas ref={canvasRef} />}
    </div>
  );
}
