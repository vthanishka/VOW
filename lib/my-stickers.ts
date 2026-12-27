import { rememberImages } from "./collecting.ts";
import type { ImageAsset, Library } from "./types.ts";

/** Stickers someone made from their own photos. They're kept until they delete them, even when no page uses them. */
export const myStickers = (library: Library): ImageAsset[] =>
  (library.stickers ?? []).flatMap((id) => (library.images[id] ? [library.images[id]] : []));

export const keepSticker = (library: Library, image: ImageAsset): Library => ({
  ...library,
  images: rememberImages(library, [image]),
  stickers: [image.id, ...(library.stickers ?? []).filter((id) => id !== image.id)],
});

/** Takes it out of the list. Pages that already have it keep it. */
export const forgetSticker = (library: Library, id: string): Library => ({ ...library, stickers: (library.stickers ?? []).filter((s) => s !== id) });
