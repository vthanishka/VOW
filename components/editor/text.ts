import Konva from "konva";
import { LINE_HEIGHT } from "@/components/board-preview";
import { FONTS } from "@/lib/fonts";
import type { BoardElement, FontName } from "@/lib/types";

type TextElement = Extract<BoardElement, { type: "text" }>;

export function fontFamily(font: FontName) {
  const loaded = getComputedStyle(document.documentElement).getPropertyValue(`--font-${font}`).trim();
  return `${loaded || "Georgia"}, ${FONTS.find((f) => f.id === font)?.generic ?? "serif"}`;
}

export const fontStyle = (e: TextElement) => `${e.italic ? "italic " : ""}${e.weight ?? 400}`;

/** The canvas can't draw with a font until the browser has fetched it. */
export async function loadFonts() {
  const fonts = FONTS.flatMap(({ id }) => [`40px ${fontFamily(id)}`, `700 40px ${fontFamily(id)}`]);
  await Promise.allSettled([...fonts, `italic 40px ${fontFamily("serif")}`, `italic 40px ${fontFamily("editorial")}`].map((font) => document.fonts.load(font)));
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
