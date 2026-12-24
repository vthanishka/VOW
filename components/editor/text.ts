import Konva from "konva";
import { LINE_HEIGHT } from "@/components/board-preview";
import type { BoardElement, FontName } from "@/lib/types";

type TextElement = Extract<BoardElement, { type: "text" }>;

export function fontFamily(font: FontName) {
  const loaded = getComputedStyle(document.documentElement).getPropertyValue(`--font-${font}`).trim();
  return `${loaded || "Georgia"}, ${{ serif: "serif", sans: "sans-serif", hand: "cursive" }[font]}`;
}

export const fontStyle = (e: TextElement) => `${e.italic ? "italic " : ""}${e.weight ?? 400}`;

/** The canvas can't draw with a font until the browser has fetched it. */
export async function loadFonts() {
  const fonts = (["serif", "sans", "hand"] as const).flatMap((font) => [`40px ${fontFamily(font)}`, `700 40px ${fontFamily(font)}`]);
  await Promise.allSettled([...fonts, `italic 40px ${fontFamily("serif")}`].map((font) => document.fonts.load(font)));
}

/** Text boxes are always exactly as tall as their words. */
export function fitText<T extends BoardElement>(element: T): T {
  if (element.type !== "text") return element;
  const e: TextElement = element;
  const node = new Konva.Text({
    text: e.text || " ", width: e.width, fontSize: e.fontSize, lineHeight: e.lineHeight ?? LINE_HEIGHT,
    fontFamily: fontFamily(e.font), fontStyle: fontStyle(e),
  });
  const height = node.height();
  node.destroy();
  return { ...element, height };
}
