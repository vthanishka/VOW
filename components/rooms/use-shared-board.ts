"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import type { Editor } from "@/components/editor/use-board";
import { roomMessage } from "@/lib/rooms";
import { sendChanges, sendPhoto, watchBoard, watchPhotos } from "@/lib/rooms-store";
import { SharedBoard, type Page } from "@/lib/shared-board";
import type { ImageAsset } from "@/lib/types";

/** How often your changes go out while you're busy. Quick enough to feel live, slow enough to stay within the free plan. */
const SEND_EVERY = 300;

export type LiveBoard = Editor & {
  page: Page;
  /** Null until the board has arrived, then whether we're connected. */
  live: boolean | null;
  /** Why the board can't be opened at all. */
  closed: unknown;
  /** Whoever else just changed something. */
  busy: string | null;
};

/** A room's board. Every change goes to everyone who is there, and theirs come here. */
export function useSharedBoard(roomId: string, me: string): LiveBoard {
  const [board] = useState(() => new SharedBoard());
  const [, draw] = useReducer((n: number) => n + 1, 0);
  const [photos, setPhotos] = useState<ImageAsset[] | null>(null);
  const [added, setAdded] = useState<Record<string, ImageAsset>>({});
  const [opened, setOpened] = useState(false);
  const wasOpen = useRef(false);
  const [connected, setConnected] = useState(true);
  const [closed, setClosed] = useState<unknown>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const unsentPhotos = useRef(new Map<string, ImageAsset>());
  const sentPhotos = useRef(new Set<string>());

  const flush = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const pictures = [...unsentPhotos.current.values()];
    unsentPhotos.current.clear();
    for (const image of pictures) {
      sendPhoto(roomId, me, image).catch((error) => {
        unsentPhotos.current.set(image.id, image);
        setProblem(roomMessage(error));
      });
    }
    // One batch holds at most 500 changes.
    const all = board.take();
    for (let i = 0; i < all.length; i += 400) {
      const some = all.slice(i, i + 400);
      sendChanges(roomId, me, some).then(() => { board.sent(some); draw(); }, (error) => { board.failed(some); setProblem(roomMessage(error)); draw(); });
    }
    draw();
  }, [board, roomId, me]);
  const changed = useCallback(() => {
    timer.current ??= setTimeout(flush, SEND_EVERY);
    draw();
  }, [flush]);

  useEffect(() => {
    let settle: ReturnType<typeof setTimeout> | undefined;
    const stop = [
      watchBoard(roomId, (changes, live, by) => {
        board.receive(changes);
        setConnected(live);
        // The first answer is the board as it already was, not something a friend just did.
        if (wasOpen.current && by && by !== me) {
          setBusy(by);
          clearTimeout(settle);
          settle = setTimeout(() => setBusy(null), 2500);
        }
        if (live) {
          wasOpen.current = true;
          setOpened(true);
        }
        draw();
      }, setClosed),
      watchPhotos(roomId, setPhotos, setClosed),
    ];
    return () => {
      clearTimeout(settle);
      for (const s of stop) s();
    };
  }, [board, roomId, me]);

  // Don't lose the last moment of work when leaving.
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      flush();
      if (board.waiting) event.preventDefault();
    };
    addEventListener("beforeunload", warn);
    addEventListener("pagehide", flush);
    return () => {
      removeEventListener("beforeunload", warn);
      removeEventListener("pagehide", flush);
      flush();
    };
  }, [board, flush]);

  const edit = useCallback<Editor["edit"]>((change, step = null) => { if (board.edit(change, step)) changed(); }, [board, changed]);
  const editElements = useCallback<Editor["editElements"]>(
    (ids, change, step = null) => edit((c) => ({ ...c, elements: c.elements.map((e) => (ids.includes(e.id) ? change(e) : e)) }), step),
    [edit],
  );
  const addImage = useCallback((image: ImageAsset) => {
    setAdded((known) => ({ ...known, [image.id]: image }));
    if (sentPhotos.current.has(image.id)) return;
    sentPhotos.current.add(image.id);
    unsentPhotos.current.set(image.id, image);
  }, []);

  return {
    ...board.now, page: board.page, busy, closed, live: opened && photos ? connected : null,
    // Your own copy of a photo is sharper than the small one friends get.
    images: { ...Object.fromEntries((photos ?? []).map((i) => [i.id, i])), ...added },
    addImage, edit, editElements, problem,
    save: useCallback(() => { setProblem(null); flush(); }, [flush]),
    status: problem ? "problem" : board.waiting ? "saving" : "saved",
    undo: useCallback(() => { if (board.undo()) changed(); }, [board, changed]),
    redo: useCallback(() => { if (board.redo()) changed(); }, [board, changed]),
    canUndo: board.canUndo, canRedo: board.canRedo,
  };
}
