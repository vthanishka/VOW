"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, Bookmark, ExternalLink, FolderPlus, LayoutDashboard, X } from "lucide-react";
import { AddToDialog, type AddTo } from "@/components/add-to-dialog";
import { heartPop, littleHearts } from "@/components/cute";
import { Notice } from "@/components/library-gate";
import { Masonry, MasonrySkeleton } from "@/components/masonry";
import { Credit, Picture, titleOf } from "@/components/picture";
import { restoreSaved, saveImages, unsaveImages } from "@/lib/collecting";
import type { ImageResponse } from "@/lib/images/search";
import { countKept, mainWords } from "@/lib/images/used";
import type { ImageAsset, Library } from "@/lib/types";
import { useImageUrl } from "@/lib/uploads";
import { useNotice } from "@/lib/use-library";
import { useMayKeep } from "@/lib/use-may-keep";

/**
 * What you can do with any picture, wherever it appears: save it, add it to a
 * collection or board, or look closer. Render `ui` once on the page.
 */
export function useImageTools(library: Library | null) {
  /** The photo you're looking at, on top of the ones you came through. */
  const [trail, setTrail] = useState<ImageAsset[]>([]);
  const open = trail.at(-1);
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

  /** Says whether it was saved just now. */
  function toggleSaved(image: ImageAsset): boolean {
    if (!mayKeep()) return false;
    if (saved.has(image.id)) unsave([image], `“${titleOf(image)}”`);
    else {
      countKept([image]);
      run((l) => saveImages(l, [image]), `Saved “${titleOf(image)}”. Immaculate taste.`);
      return true;
    }
    return false;
  }
  /** Two quick taps on a photo save it. They never take it out again, as that's easy to do by accident. */
  function love(image: ImageAsset, x: number, y: number) {
    if (!library || (!saved.has(image.id) && !toggleSaved(image))) return;
    heartPop(x, y);
  }
  const add = (to: AddTo, images: ImageAsset[], done?: () => void) => mayKeep() && setAdding({ to, images, done });

  const buttons = (image: ImageAsset, words: boolean) => {
    const title = titleOf(image), isSaved = saved.has(image.id);
    return (
      <>
        <button type="button" className="save-button" disabled={!library} aria-pressed={isSaved} aria-label={`Save ${title}`} title={isSaved ? "Remove from Saved" : "Save"} onClick={(e) => { if (toggleSaved(image)) littleHearts(e.currentTarget); }}>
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
      {open && (
        <ImageDetails image={open} actions={buttons(open, true)} card={(image) => buttons(image, false)} notice={<Notice notice={notice} />} onLove={(x, y) => love(open, x, y)}
          onOpen={(image) => setTrail([...trail, image])} onBack={trail.length > 1 ? () => setTrail(trail.slice(0, -1)) : null} onClose={() => setTrail([])} />
      )}
      {adding && library && (
        <AddToDialog library={library} images={adding.images} to={adding.to} onClose={() => setAdding(null)}
          onDone={(message) => { say(message); adding.done?.(); }} />
      )}
    </>
  );

  return { ui, card: (image: ImageAsset) => buttons(image, false), open: (image: ImageAsset) => setTrail([image]), add, unsave, run, say };
}

/** A closer look at one picture, with more like it underneath to fall into. The page behind keeps its place. */
function ImageDetails({ image, actions, card, notice, onLove, onOpen, onBack, onClose }: {
  image: ImageAsset; actions: ReactNode; card: (image: ImageAsset) => ReactNode; notice: ReactNode;
  onLove: (x: number, y: number) => void; onOpen: (image: ImageAsset) => void; onBack: (() => void) | null; onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const url = useImageUrl(image.fullUrl);
  const [failed, setFailed] = useState(false);
  const close = useCallback(onClose, [onClose]);

  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  useEffect(() => {
    setFailed(false);
    ref.current?.scrollTo(0, 0);
  }, [image.id]);

  return (
    <dialog ref={ref} className="closeup" aria-label={titleOf(image)} onCancel={(e) => { e.preventDefault(); close(); }}
      onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="closeup-tools">
        {onBack && <button type="button" aria-label="Back to the last photo" onClick={onBack}><ArrowLeft size={20} aria-hidden /></button>}
        <button type="button" className="closeup-close" aria-label="Close" onClick={close}><X size={20} aria-hidden /></button>
      </div>
      <div className="closeup-main" key={image.id}>
        {failed || url === null ? <Picture image={image} /> : (
          <img className="closeup-photo" title="Double-tap to save" onDoubleClick={(e) => onLove(e.clientX, e.clientY)} src={url} alt={titleOf(image)} width={image.width} height={image.height}
            style={{ backgroundColor: image.color }} onError={() => setFailed(true)} />
        )}
        <div className="closeup-words">
          <div className="closeup-actions">{actions}</div>
          <h2>{titleOf(image)}</h2>
          <Credit image={image} />
          {notice}
          {image.sourceUrl && (
            <p><a href={image.sourceUrl} target="_blank" rel="noreferrer">See where this photo came from <ExternalLink size={14} aria-hidden /></a></p>
          )}
        </div>
      </div>
      <MoreLike key={`more-${image.id}`} image={image} card={card} onOpen={onOpen} />
    </dialog>
  );
}

function MoreLike({ image, card, onOpen }: { image: ImageAsset; card: (image: ImageAsset) => ReactNode; onOpen: (image: ImageAsset) => void }) {
  // Your own photos are never described to a search.
  const words = image.provider === "upload" || image.provider === "room" ? "" : mainWords(image.title);
  const [more, setMore] = useState<ImageAsset[] | null>(null);
  const ref = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  // Asked for only once someone scrolls towards it, to save the hourly requests.
  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), { root: ref.current.closest("dialog"), rootMargin: "200px" });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!words || !near) return;
    const controller = new AbortController();
    fetch(`/api/images?q=${encodeURIComponent(words)}`, { signal: controller.signal })
      .then(async (response) => {
        const found: ImageResponse = await response.json();
        const fitting = found.matches === undefined ? found.images : found.images.slice(0, Math.max(20, found.matches + (found.close ?? 0)));
        setMore(fitting.filter((i) => i.id !== image.id));
      })
      .catch(() => !controller.signal.aborted && setMore([]));
    return () => controller.abort();
  }, [words, near, image.id]);
  if (!words || more?.length === 0) return null;
  return (
    <section ref={ref} className="more-like" aria-labelledby="more-like">
      <h2 id="more-like">More like this</h2>
      {more ? <Masonry images={more} actions={card} onOpen={onOpen} /> : <MasonrySkeleton />}
    </section>
  );
}
