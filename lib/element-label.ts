import { materialLabel } from "./materials.ts";
import { STICKERS } from "./stickers.ts";
import type { BoardElement, ImageAsset } from "./types.ts";

/** What to call an item in Layers and other lists. */
export function elementLabel(e: BoardElement, images: Record<string, ImageAsset>): string {
  if (e.name) return e.name;
  switch (e.type) {
    case "image": return images[e.imageId]?.title || "Image";
    case "text": return e.text.trim().slice(0, 40) || "Empty text";
    case "note": return `Note: ${e.text.trim().slice(0, 30) || "empty"}`;
    case "shape": return e.shape === "ellipse" ? "Circle" : "Rectangle";
    case "sticker": return STICKERS.find((s) => s.id === e.sticker)?.label ?? "Sticker";
    case "material": return materialLabel(e.material);
  }
}
