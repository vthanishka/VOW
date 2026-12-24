"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Bookmark, ExternalLink, FolderPlus, LayoutDashboard, X } from "lucide-react";
import { AddToDialog, type AddTo } from "@/components/add-to-dialog";
import { Notice } from "@/components/library-gate";
import { Credit, Picture, titleOf } from "@/components/picture";
import { restoreSaved, saveImages, unsaveImages } from "@/lib/collecting";
import type { ImageAsset, Library } from "@/lib/types";
import { useImageUrl } from "@/lib/uploads";
import { useNotice } from "@/lib/use-library";
import { useMayKeep } from "@/lib/use-may-keep";

/**
 * What you can do with any picture, wherever it appears: save it, add it to a
 * collection or board, or look closer. Render `ui` once on the page.
 */
export function useImageTools(library: Library | null) {
  const [open, setOpen] = useState<ImageAsset | null>(null);
  const [adding, setAdding] = useState<{ to: AddTo; images: ImageAsset[]; done?: () => void } | null>(null);
  const { notice, say, run } = useNotice();
  const mayKeep = useMayKeep();
  const saved = new Set(library?.saved.map((e) => e.imageId));

  /** Unsaves images and offers to put them back. */
  function unsave(images: ImageAsset[], what: string) {
    if (!library) return;
    const ids = images.map((i) => i.id);
    const entries = library.saved.filter((e) => ids.includes(e.imageId));
    run((l) => unsaveImages(l, ids), (
      <>Removed {what} from Saved. <button type="button" onClick={() => run((l) => restoreSaved(l, entries, images), `Put ${what} back in Saved.`)}>Undo</button></>
    ));
  }

  function toggleSaved(image: ImageAsset) {
    if (!mayKeep()) return;
    if (saved.has(image.id)) unsave([image], `“${titleOf(image)}”`);
    else run((l) => saveImages(l, [image]), `Saved “${titleOf(image)}”. Immaculate taste.`);
  }
  const add = (to: AddTo, images: ImageAsset[], done?: () => void) => mayKeep() && setAdding({ to, images, done });

  const buttons = (image: ImageAsset, words: boolean) => {
    const title = titleOf(image), isSaved = saved.has(image.id);
    return (
      <>
        <button type="button" className="save-button" disabled={!library} aria-pressed={isSaved} aria-label={`Save ${title}`} title={isSaved ? "Remove from Saved" : "Save"} onClick={() => toggleSaved(image)}>
          <Bookmark size={16} aria-hidden fill={isSaved ? "currentColor" : "none"} /> {words && (isSaved ? "Saved" : "Save")}
        </button>
        <button type="button" disabled={!library} aria-label={`Add ${title} to a collection`} title="Add to a collection" onClick={() => add("collection", [image])}>
          <FolderPlus size={16} aria-hidden /> {words && "Collection"}
        </button>
        <button type="button" disabled={!library} aria-label={`Add ${title} to a board`} title="Add to a board" onClick={() => add("board", [image])}>
          <LayoutDashboard size={16} aria-hidden /> {words && "Board"}
        </button>
      </>
    );
  };

  const ui = (
    <>
      <div className="toast"><Notice notice={notice} /></div>
      {open && <ImageDetails image={open} actions={buttons(open, true)} notice={<Notice notice={notice} />} onClose={() => setOpen(null)} />}
      {adding && library && (
        <AddToDialog library={library} images={adding.images} to={adding.to} onClose={() => setAdding(null)}
          onDone={(message) => { say(message); adding.done?.(); }} />
      )}
    </>
  );

  return { ui, card: (image: ImageAsset) => buttons(image, false), open: setOpen, add, unsave, run, say };
}

/** A closer look at one picture: a drawer on wide screens, the whole screen on phones. The page behind keeps its place. */
function ImageDetails({ image, actions, notice, onClose }: { image: ImageAsset; actions: ReactNode; notice: ReactNode; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const url = useImageUrl(image.fullUrl);
  const [failed, setFailed] = useState(false);
  const close = useCallback(onClose, [onClose]);

  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  useEffect(() => setFailed(false), [image.id]);

  return (
    <dialog ref={ref} className="drawer" aria-label={titleOf(image)} onCancel={(e) => { e.preventDefault(); close(); }}
      onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="drawer-body">
        <button type="button" className="drawer-close" aria-label="Close" onClick={close}><X size={20} aria-hidden /></button>
        {failed || url === null ? <Picture image={image} /> : (
          <img className="drawer-photo" src={url} alt={titleOf(image)} width={image.width} height={image.height}
            style={{ backgroundColor: image.color }} onError={() => setFailed(true)} />
        )}
        <h2>{titleOf(image)}</h2>
        <Credit image={image} />
        <div className="drawer-actions">{actions}</div>
        {notice}
        {image.sourceUrl && (
          <p><a href={image.sourceUrl} target="_blank" rel="noreferrer">See where this photo came from <ExternalLink size={14} aria-hidden /></a></p>
        )}
      </div>
    </dialog>
  );
}
