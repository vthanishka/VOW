"use client";

import { useEffect, useRef } from "react";
import type { Editor } from "@/components/editor/use-board";
import { CLIP_TYPE, clipWords, pastedWords, placeClip, readClip, writeClip } from "@/lib/clipboard";
import { UserError } from "@/lib/names";
import type { Board, BoardElement } from "@/lib/types";
import { saveUpload } from "@/lib/uploads";

/** Writing somewhere, or a window is open: the clipboard isn't ours then. */
const busyElsewhere = (event: Event) =>
  !!(event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable], dialog")) || !!document.querySelector("dialog[open]");
const wordsSelected = () => !!getSelection()?.toString();

/** Copy, cut and paste: things from this board or another one, pictures, and words. */
export function useClipboard({ board, editor, selected, onRemove, onPick, onFiles, onWords, say }: {
  board: Board;
  editor: Editor;
  selected: BoardElement[];
  /** Takes away what's selected, for Cut. */
  onRemove: () => void;
  onPick: (ids: string[]) => void;
  onFiles: (files: File[]) => void;
  onWords: (text: string) => void;
  say: (message: string) => void;
}) {
  const last = useRef({ text: "", times: 0 });

  async function pasteThings(text: string): Promise<boolean> {
    const clip = readClip(text);
    if (!clip) return false;
    last.current = { text, times: last.current.text === text ? last.current.times + 1 : 1 };
    const { times } = last.current;
    try {
      // Friends' photos come from a room as part of the picture itself. Here they become photos of your own.
      for (const image of clip.images) {
        if (!image.fullUrl.startsWith("data:")) { editor.addImage(image); continue; }
        const blob = await (await fetch(image.fullUrl)).blob(), kept = await saveUpload(new File([blob], image.title || "From a room", { type: blob.type }));
        editor.addImage(kept);
        clip.elements = clip.elements.map((e) => (e.type === "image" && e.imageId === image.id ? { ...e, imageId: kept.id } : e));
      }
    } catch (error) {
      say(error instanceof UserError ? error.message : "That couldn’t be pasted here.");
      return true;
    }
    const pasted = placeClip(clip, board, editor.elements.map((e) => e.id), times);
    editor.edit((c) => ({ ...c, elements: [...c.elements, ...pasted] }));
    onPick(pasted.map((e) => e.id));
    say(clip.from === board.id ? "" : pasted.length === 1 ? "Pasted from your other board." : `Pasted ${pasted.length} things from your other board.`);
    return true;
  }

  function onCopy(event: ClipboardEvent) {
    const cut = event.type === "cut", things = cut ? selected.filter((e) => !e.locked) : selected;
    if (busyElsewhere(event) || wordsSelected() || !things.length || !event.clipboardData) return;
    event.preventDefault();
    event.clipboardData.setData(CLIP_TYPE, writeClip(board, things, editor.images, cut));
    event.clipboardData.setData("text/plain", clipWords(things));
    if (cut) onRemove();
    say(`${cut ? "Cut" : "Copied"}. Paste ${things.length === 1 ? "it" : "them"} here or on another board.`);
  }

  function onPaste(event: ClipboardEvent) {
    const data = event.clipboardData;
    if (busyElsewhere(event) || !data) return;
    const things = data.getData(CLIP_TYPE), files = [...data.files].filter((f) => f.type.startsWith("image/")), text = pastedWords(data.getData("text/plain"));
    if (things) void pasteThings(things).then((done) => { if (!done && text) onWords(text); });
    else if (files.length) onFiles(files.map((f) => (/^image\.\w+$/.test(f.name) ? new File([f], "Pasted picture", { type: f.type }) : f)));
    else if (text) onWords(text);
    else return;
    event.preventDefault();
  }

  const latest = useRef({ onCopy, onPaste, selected });
  useEffect(() => {
    latest.current = { onCopy, onPaste, selected };
  });
  useEffect(() => {
    const copy = (event: ClipboardEvent) => latest.current.onCopy(event), paste = (event: ClipboardEvent) => latest.current.onPaste(event);
    // Safari only offers Copy and Cut when words are selected, unless a page says it has something.
    const offer = (event: Event) => { if (!busyElsewhere(event) && !wordsSelected() && latest.current.selected.length) event.preventDefault(); };
    document.addEventListener("copy", copy);
    document.addEventListener("cut", copy);
    document.addEventListener("paste", paste);
    document.addEventListener("beforecopy", offer);
    document.addEventListener("beforecut", offer);
    return () => {
      document.removeEventListener("copy", copy);
      document.removeEventListener("cut", copy);
      document.removeEventListener("paste", paste);
      document.removeEventListener("beforecopy", offer);
      document.removeEventListener("beforecut", offer);
    };
  }, []);
}
