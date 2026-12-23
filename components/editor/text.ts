import Konva from "konva";
import { LINE_HEIGHT } from "@/components/board-preview";
import type { BoardElement } from "@/lib/types";

type TextElement = Extract<BoardElement, { type: "text" }>;

export function fontFamily(font: "serif" | "sans") {
  const loaded = getComputedStyle(document.documentElement).getPropertyValue(`--font-${font}`).trim();
  return `${loaded || "Georgia"}, ${font === "serif" ? "serif" : "sans-serif"}`;
}

/** The canvas can't draw with a font until the browser has fetched it. */
export async function loadFonts() {
  await Promise.allSettled([
    document.fonts.load(`40px ${fontFamily("serif")}`),
    document.fonts.load(`italic 40px ${fontFamily("serif")}`),
    document.fonts.load(`40px ${fontFamily("sans")}`),
  ]);
}

/** Text boxes are always exactly as tall as their words. */
export function fitText<T extends BoardElement>(element: T): T {
  if (element.type !== "text") return element;
  const e: TextElement = element;
  const node = new Konva.Text({
    text: e.text || " ", width: e.width, fontSize: e.fontSize, lineHeight: LINE_HEIGHT,
    fontFamily: fontFamily(e.font), fontStyle: e.italic ? "italic" : "normal",
  });
  const height = node.height();
  node.destroy();
  return { ...element, height };
}
