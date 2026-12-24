import type { CSSProperties } from "react";
import { Cover } from "@/components/picture";
import { FOLDER_COLORS, type FolderColor } from "@/lib/folders";
import type { ImageAsset } from "@/lib/types";
import "./folder.css";

/** The back of a folder, with its curved tab. */
export function FolderBack() {
  return (
    <svg className="folder-back" viewBox="0 0 104 86" preserveAspectRatio="none" aria-hidden>
      <path d="M0 8Q0 0 8 0H29C38 0 38 8.5 47 8.5H96Q104 8.5 104 16.5V78Q104 86 96 86H8Q0 86 0 78Z" />
    </svg>
  );
}

/** A folder with a few pictures peeking out, or the folders inside it. */
export function Folder({ color, images = [], inside = [] }: { color: FolderColor; images?: ImageAsset[]; inside?: FolderColor[] }) {
  const { back, front } = FOLDER_COLORS[color];
  return (
    <span className="folder" data-filled={images.length + inside.length > 0 || undefined} style={{ "--back": back, "--front": front } as CSSProperties} aria-hidden>
      <FolderBack />
      {images.slice(0, 3).map((image) => <span key={image.id} className="folder-print"><Cover image={image} /></span>)}
      {images.length === 0 && inside.slice(0, 3).map((c, i) => (
        <span key={i} className="folder-print folder-mini" style={{ "--back": FOLDER_COLORS[c].back, "--front": FOLDER_COLORS[c].front } as CSSProperties}><FolderBack /></span>
      ))}
      <span className="folder-front" />
    </span>
  );
}
