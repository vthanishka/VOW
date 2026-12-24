import type { BoardElement, FrameName } from "./types.ts";

type ImageElement = Extract<BoardElement, { type: "image" }>;
export type Box = { x: number; y: number; width: number; height: number };

export const FRAMES: { id: FrameName; label: string }[] = [
  { id: "none", label: "No frame" }, { id: "print", label: "White border" }, { id: "polaroid", label: "Instant photo" },
  { id: "thin", label: "Thin line" }, { id: "arch", label: "Arch" }, { id: "oval", label: "Oval" },
];

/** Where the photo sits inside its frame. */
export function photoBox(frame: FrameName | undefined, width: number, height: number): Box {
  const edge = Math.min(width, height) * 0.05;
  switch (frame) {
    case "print": case "thin": return { x: edge, y: edge, width: width - edge * 2, height: height - edge * 2 };
    case "polaroid": return { x: edge, y: edge, width: width - edge * 2, height: height - edge * 4.4 };
    default: return { x: 0, y: 0, width, height };
  }
}

/** The outline an arch or oval is cut to, or null for straight edges. */
export function cutOutline(frame: FrameName | undefined, width: number, height: number): string | null {
  const rx = width / 2;
  if (frame === "oval") return `M0 ${height / 2}A${rx} ${height / 2} 0 1 1 ${width} ${height / 2}A${rx} ${height / 2} 0 1 1 0 ${height / 2}Z`;
  if (frame === "arch") {
    const ry = Math.min(rx, height);
    return `M0 ${height}V${ry}A${rx} ${ry} 0 0 1 ${width} ${ry}V${height}Z`;
  }
  return null;
}

/** Which part of the photo to show. The rest is trimmed. */
export function cropBox(photo: { width: number; height: number }, box: { width: number; height: number }, crop: ImageElement["crop"]): Box {
  const { x, y, zoom } = crop ?? { x: 0.5, y: 0.5, zoom: 1 };
  const scale = (Math.max(box.width / photo.width, box.height / photo.height) || 1) * Math.max(1, zoom);
  const width = box.width / scale, height = box.height / scale;
  return { x: (photo.width - width) * x, y: (photo.height - height) * y, width, height };
}

/** The biggest the whole photo can be inside its box, centred. */
export function fitBox(photo: { width: number; height: number }, box: Box): Box {
  const scale = Math.min(box.width / photo.width, box.height / photo.height);
  const width = photo.width * scale, height = photo.height * scale;
  return { x: box.x + (box.width - width) / 2, y: box.y + (box.height - height) / 2, width, height };
}
