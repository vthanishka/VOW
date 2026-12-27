"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { Cover } from "@/components/picture";
import { forgetSticker, myStickers } from "@/lib/my-stickers";
import { PHOTO_STICKERS, stickerUrl, type PhotoSticker } from "@/lib/stickers";
import type { ImageAsset, Library } from "@/lib/types";
import { changeLibrary } from "@/lib/use-library";
import { StickerMaker } from "./sticker-maker";
import "./stickers.css";

/** Every sticker there is: your own first, then the ones that come with VOW. Boards and Yearbooks share it. */
export function StickerPicker({ library, onPick, onMine }: { library: Library; onPick: (sticker: PhotoSticker) => void; onMine: (image: ImageAsset) => void }) {
  const [making, setMaking] = useState(false);
  return (
    <>
      <ul className="sticker-sheet" aria-label="Stickers">
        <li><button type="button" className="sticker-new" onClick={() => setMaking(true)}><Plus size={20} aria-hidden /> Make your own</button></li>
        {myStickers(library).map((image) => (
          <li key={image.id}>
            <button type="button" aria-label="Add your sticker" title="Your sticker" onClick={() => onMine(image)}><Cover image={{ ...image, color: "transparent" }} /></button>
            <button type="button" className="sticker-forget" aria-label="Delete your sticker" title="Delete" onClick={() => changeLibrary((l) => forgetSticker(l, image.id))}><X size={12} aria-hidden /></button>
          </li>
        ))}
        {PHOTO_STICKERS.map((s) => (
          <li key={s.id}><button type="button" aria-label={`Add ${s.label.toLowerCase()}`} title={s.label} onClick={() => onPick(s)}><img src={stickerUrl(s.id)} alt="" width={s.width} height={s.height} loading="lazy" draggable={false} /></button></li>
        ))}
      </ul>
      {making && <StickerMaker onClose={() => setMaking(false)} onDone={(image) => { setMaking(false); onMine(image); }} />}
    </>
  );
}
