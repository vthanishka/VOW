import { readImage } from "./shared-board.ts";
import { isBoard } from "./repository.ts";
import type { Board, ImageAsset, Library } from "./types.ts";

/**
 * A board anyone with its link can look at. It's a copy from the moment it was
 * shared: what you hid, the names you gave your layers and anything private
 * about its photos stay behind. lib/share-store.ts does the talking to the database.
 */

export const isToken = (token: string) => /^[0-9a-f]{48}$/.test(token);
/** A document holds a megabyte. */
export const MOST = 900_000;
export type Shared = { board: Board; images: Library["images"]; by: string };

/** The copy that's sent, and the photos of your own that have to go with it. */
export function shareable(board: Board, images: Library["images"]): { data: string; uploads: ImageAsset[] } {
  const elements = board.elements.filter((e) => !e.hidden).map(({ name: _, ...e }) => e as Board["elements"][number]);
  const used = [...new Set(elements.flatMap((e) => (e.type === "image" ? [e.imageId] : [])))].flatMap((id) => (images[id] ? [images[id]] : []));
  const pictures = used.map(({ downloadUrl: _, ...i }) => (i.provider === "upload" ? { ...i, title: "", thumbUrl: "", fullUrl: "" } : i));
  const page = { name: board.name, width: board.width, height: board.height, background: board.background };
  return { data: JSON.stringify({ page, elements, images: pictures }), uploads: used.filter((i) => i.provider === "upload") };
}

/** Reads one that came over the internet, from someone we don't know. Null for anything damaged. */
export function readShared(data: { data?: unknown; by?: unknown }, photos: Map<string, string>): Shared | null {
  try {
    const { page, elements, images } = JSON.parse(String(data.data));
    const board = { ...page, id: "shared", workspaceId: "shared", createdAt: "", updatedAt: "", elements };
    if (!isBoard(board) || !Array.isArray(images) || board.width > 4000 || board.height > 4000) return null;
    const found: Library["images"] = {};
    for (const image of images) {
      const own = image?.provider === "upload" ? photos.get(image.id) : undefined;
      const read = readImage({ content: JSON.stringify(own ? { ...image, thumbUrl: own, fullUrl: own } : image) });
      if (read) found[read.id] = read;
    }
    return { board: board as Board, images: found, by: String(data.by ?? "").slice(0, 40) };
  } catch {
    return null;
  }
}
