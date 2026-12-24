import type { Collection, Library } from "./types.ts";

/** Folder colours: the back, then the front. */
export const FOLDER_COLORS = {
  yellow: { label: "Butter yellow", back: "#f3e48a", front: "#fbf4ae" },
  pink: { label: "Bubblegum pink", back: "#ff6f9b", front: "#ffa3d4" },
  mint: { label: "Mint green", back: "#abd9b3", front: "#c5eec8" },
  lilac: { label: "Lilac", back: "#c3a2c6", front: "#dfbbe3" },
  blue: { label: "Sky blue", back: "#7f9acb", front: "#a9c8ff" },
  magenta: { label: "Magenta", back: "#a82e77", front: "#d03892" },
  blush: { label: "Blush", back: "#fbcfe8", front: "#fdeafd" },
  burgundy: { label: "Burgundy", back: "#5e0022", front: "#8a1c40" },
  grey: { label: "Soft grey", back: "#c3c4bf", front: "#e2e3de" },
  navy: { label: "Slate navy", back: "#414f68", front: "#5b6b8a" },
  tan: { label: "Tan", back: "#a58a67", front: "#c1a683" },
} as const;

export type FolderColor = keyof typeof FOLDER_COLORS;
export const folderColors = Object.keys(FOLDER_COLORS) as FolderColor[];
/** What folders get by themselves: the ones that go with the rest of VOW. The others are there to choose. */
const USUAL: FolderColor[] = ["blue", "burgundy", "grey", "navy", "tan"];

/** The chosen colour, or one that always stays the same for that id. */
export function folderColor({ id, color }: { id: string; color?: string }): FolderColor {
  if (color && Object.hasOwn(FOLDER_COLORS, color)) return color as FolderColor;
  const sum = [...id].reduce((total, letter) => (total * 31 + letter.charCodeAt(0)) % 9973, 0);
  return USUAL[sum % USUAL.length];
}

/** The next colour in line that this workspace uses least, so neighbours rarely match. */
export function nextFolderColor(library: Library, workspaceId: string): FolderColor {
  const used = library.collections.filter((c: Collection) => c.workspaceId === workspaceId).map(folderColor);
  const times = (color: FolderColor) => used.filter((u) => u === color).length;
  return USUAL.reduce((best, color) => (times(color) < times(best) ? color : best));
}
