"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { updateBoard } from "@/lib/boards";
import type { Board, BoardBackground, BoardElement, ImageAsset } from "@/lib/types";
import { changeLibrary } from "@/lib/use-library";
import { keepVersion } from "@/lib/versions";

export type Content = { elements: BoardElement[]; background: BoardBackground };
type Edit = (content: Content) => Content;
type History = { past: Content[]; now: Content; future: Content[]; step: string | null };
type Action = { type: "edit"; edit: Edit; step: string | null } | { type: "undo" } | { type: "redo" } | { type: "arrived"; content: Content };

const MAX_STEPS = 100;
const SAVE_DELAY = 400;

export function historyReducer(h: History, action: Action): History {
  // Undo starts again from here, as going back would undo what the other device did.
  if (action.type === "arrived") return { past: [], now: action.content, future: [], step: null };
  if (action.type === "undo") {
    if (!h.past.length) return h;
    return { past: h.past.slice(0, -1), now: h.past[h.past.length - 1], future: [h.now, ...h.future], step: null };
  }
  if (action.type === "redo") {
    if (!h.future.length) return h;
    return { past: [...h.past, h.now], now: h.future[0], future: h.future.slice(1), step: null };
  }
  const now = action.edit(h.now);
  if (now === h.now) return h;
  // Edits that share a step, such as one drag or one burst of typing, undo together.
  const past = action.step !== null && action.step === h.step ? h.past : [...h.past, h.now].slice(-MAX_STEPS);
  return { past, now, future: [], step: action.step };
}

/** What the editor needs from whatever is keeping the board: this browser, or a room. */
export type Editor = Content & {
  images: Record<string, ImageAsset>;
  addImage: (image: ImageAsset) => void;
  edit: (change: Edit, step?: string | null) => void;
  editElements: (ids: string[], change: (e: BoardElement) => BoardElement, step?: string | null) => void;
  save: () => void;
  problem: string | null;
  status: "saving" | "saved" | "problem";
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
};

/** Holds a board while it's being edited, with undo and automatic saving. */
export function useBoard(board: Board, startingImages: Record<string, ImageAsset>): Editor {
  const [history, dispatch] = useReducer(historyReducer, null, (): History => ({
    past: [], now: { elements: board.elements, background: board.background }, future: [], step: null,
  }));
  // Every picture used since opening, so undo can bring one back.
  const [images, setImages] = useState(startingImages);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const latest = useRef({ content: history.now, images });
  latest.current = { content: history.now, images };
  const savedContent = useRef(history.now);

  const save = useCallback(() => {
    const { content, images: known } = latest.current;
    if (content === savedContent.current) return;
    const used = content.elements.flatMap((e) => (e.type === "image" && known[e.imageId] ? [known[e.imageId]] : []));
    const error = changeLibrary((library) => updateBoard(library, board.id, content, used));
    setProblem(error);
    setSaving(false);
    if (error) return;
    // How it looked until now goes into its older versions. A board that can't keep them still saves.
    keepVersion(board.id, savedContent.current, content, known).catch(() => {});
    savedContent.current = content;
  }, [board.id]);

  useEffect(() => {
    if (history.now === savedContent.current) return setSaving(false);
    setSaving(true);
    const timer = setTimeout(save, SAVE_DELAY);
    return () => clearTimeout(timer);
  }, [history.now, save]);

  // The same board was changed on another device. Take that in, unless something here isn't saved yet.
  useEffect(() => {
    if (latest.current.content !== savedContent.current) return;
    const content = { elements: board.elements, background: board.background };
    if (JSON.stringify(content) === JSON.stringify(savedContent.current)) return;
    keepVersion(board.id, savedContent.current, null, latest.current.images).catch(() => {});
    savedContent.current = content;
    setImages((known) => ({ ...known, ...startingImages }));
    dispatch({ type: "arrived", content });
    // Only when the board itself changes.
  }, [board]);

  // Don't lose the last moment of work when leaving.
  useEffect(() => {
    addEventListener("pagehide", save);
    return () => {
      removeEventListener("pagehide", save);
      save();
    };
  }, [save]);

  const edit = useCallback((change: Edit, step: string | null = null) => dispatch({ type: "edit", edit: change, step }), []);
  const editElements = useCallback(
    (ids: string[], change: (e: BoardElement) => BoardElement, step: string | null = null) =>
      edit((c) => ({ ...c, elements: c.elements.map((e) => (ids.includes(e.id) ? change(e) : e)) }), step),
    [edit],
  );
  const addImage = useCallback((image: ImageAsset) => setImages((known) => ({ ...known, [image.id]: image })), []);

  return {
    ...history.now, images, addImage, edit, editElements, save, problem,
    status: problem ? "problem" : saving ? "saving" : "saved",
    undo: useCallback(() => dispatch({ type: "undo" }), []),
    redo: useCallback(() => dispatch({ type: "redo" }), []),
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
  };
}
