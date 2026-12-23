"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowDown, ArrowLeft, ArrowUp, Copy, Download, Eye, EyeOff, Images, Lock, LockOpen, Maximize, Minus, PaintBucket,
  Pencil, Plus, Redo2, Shapes, Trash2, Type, Undo2,
} from "lucide-react";
import { FormDialog, NameField, nameFrom } from "@/components/dialog";
import Canvas, { type CanvasControls } from "@/components/editor/canvas";
import { ColorField } from "@/components/editor/fields";
import { ImagePanel } from "@/components/editor/image-panel";
import { Inspector } from "@/components/editor/inspector";
import { fitText, loadFonts } from "@/components/editor/text";
import { useBoard } from "@/components/editor/use-board";
import { titleOf } from "@/components/picture";
import { renameBoard } from "@/lib/boards";
import { UserError } from "@/lib/names";
import { STICKERS } from "@/lib/stickers";
import type { Board, BoardElement, ImageAsset, Library } from "@/lib/types";
import { saveUpload } from "@/lib/uploads";
import "./editor.css";

const PANELS = [
  ["images", "Images", Images],
  ["text", "Text", Type],
  ["shapes", "Shapes", Shapes],
  ["background", "Background", PaintBucket],
] as const;

type Point = { x: number; y: number };

export function labelOf(e: BoardElement, images: Record<string, ImageAsset>) {
  switch (e.type) {
    case "image": return images[e.imageId] ? titleOf(images[e.imageId]) : "Image";
    case "text": return e.text.trim().slice(0, 40) || "Empty text";
    case "note": return `Note: ${e.text.trim().slice(0, 30) || "empty"}`;
    case "shape": return e.shape === "ellipse" ? "Circle" : "Rectangle";
    case "sticker": return STICKERS.find((s) => s.id === e.sticker)?.label ?? "Sticker";
  }
}

export default function BoardEditor({ board, library }: { board: Board; library: Library }) {
  const editor = useBoard(board, library.images);
  const { elements, background, images, edit, editElements } = editor;
  const canvas = useRef<CanvasControls>(null);
  const [ready, setReady] = useState(false);
  const [panel, setPanel] = useState<(typeof PANELS)[number][0]>("images");
  const [picked, setPicked] = useState<string[]>([]);
  const [found, setFound] = useState<ImageAsset[]>([]);
  const [renaming, setRenaming] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    void loadFonts().then(() => setReady(true));
  }, []);

  // Undo can remove something that was selected.
  const selected = elements.filter((e) => picked.includes(e.id));
  const ids = selected.map((e) => e.id);
  const movable = selected.filter((e) => !e.locked).map((e) => e.id);

  /** Adds an item around a point, or near the middle, stepping along so new items don't hide each other. */
  function add(width: number, height: number, make: (placed: Omit<BoardElement, "type">) => BoardElement, at?: Point) {
    const id = crypto.randomUUID();
    edit((c) => {
      const step = at ? 0 : ((c.elements.length % 7) - 3) * Math.min(board.width, board.height) * 0.03;
      const centre = at ?? { x: board.width / 2 + step, y: board.height / 2 + step };
      const element = fitText(make({
        id, x: Math.round(centre.x - width / 2), y: Math.round(centre.y - height / 2), width, height,
        rotation: 0, opacity: 1, locked: false, hidden: false,
      }));
      return { ...c, elements: [...c.elements, element] };
    });
    setPicked([id]);
  }

  function addImage(image: ImageAsset, at?: Point) {
    editor.addImage(image);
    const scale = Math.min((board.width * 0.42) / image.width, (board.height * 0.42) / image.height);
    add(Math.round(image.width * scale), Math.round(image.height * scale), (placed) => ({ ...placed, type: "image", imageId: image.id }), at);
  }

  async function dropFiles(files: File[], at: Point) {
    setMessage("Adding your photo…");
    let problem = "";
    for (const file of files) {
      try {
        addImage(await saveUpload(file), at);
      } catch (error) {
        problem = error instanceof UserError ? error.message : "That photo couldn’t be added.";
      }
    }
    setMessage(problem);
  }

  const unit = Math.min(board.width, board.height);
  function addText(text: string, font: "serif" | "sans", size: number) {
    add(Math.round(board.width * 0.6), size, (placed) => ({
      ...placed, type: "text", text, font, fontSize: Math.round(size), italic: false, align: "center", color: "#493024",
    }));
  }

  function remove() {
    if (!movable.length) return;
    edit((c) => ({ ...c, elements: c.elements.filter((e) => !movable.includes(e.id)) }));
    setPicked([]);
  }

  function duplicate() {
    if (!ids.length) return;
    const offset = Math.round(unit * 0.03);
    const copies = selected.map((e) => ({ ...e, id: crypto.randomUUID(), x: e.x + offset, y: e.y + offset, locked: false }));
    edit((c) => ({ ...c, elements: [...c.elements, ...copies] }));
    setPicked(copies.map((e) => e.id));
  }

  function reorder(id: string, by: 1 | -1) {
    edit((c) => {
      const from = c.elements.findIndex((e) => e.id === id), to = from + by;
      if (from < 0 || to < 0 || to >= c.elements.length) return c;
      const next = [...c.elements];
      [next[from], next[to]] = [next[to], next[from]];
      return { ...c, elements: next };
    });
  }

  async function download() {
    const blob = await canvas.current?.picture().catch(() => null);
    if (!blob) return setMessage("The picture couldn’t be made. Wait for the images to load, then try again.");
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${board.name.replace(/[\\/:*?"<>|]/g, "-")}.png`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    setMessage("Downloaded a PNG of your board.");
  }

  function onKey(event: KeyboardEvent) {
    const target = event.target as HTMLElement;
    if (target.closest("input, textarea, select, dialog") || event.altKey) return;
    const key = event.key.toLowerCase();
    const arrows: Record<string, [number, number]> = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] };
    if (event.ctrlKey || event.metaKey) {
      if (key === "z") event.shiftKey ? editor.redo() : editor.undo();
      else if (key === "y") editor.redo();
      else if (key === "d") duplicate();
      else if (key === "a") setPicked(elements.filter((e) => !e.locked && !e.hidden).map((e) => e.id));
      else return;
    } else if (key === "delete" || key === "backspace") remove();
    else if (key === "escape") setPicked([]);
    else if (key === "]" && ids.length === 1) reorder(ids[0], 1);
    else if (key === "[" && ids.length === 1) reorder(ids[0], -1);
    else if (arrows[key] && movable.length) {
      const [dx, dy] = arrows[key], far = event.shiftKey ? 10 : 1;
      editElements(movable, (e) => ({ ...e, x: e.x + dx * far, y: e.y + dy * far }), burst("nudge"));
    } else return;
    event.preventDefault();
  }
  const latestOnKey = useRef(onKey);
  useEffect(() => {
    latestOnKey.current = onKey;
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => latestOnKey.current(event);
    addEventListener("keydown", listener);
    return () => removeEventListener("keydown", listener);
  }, []);

  const status = { saving: "Saving…", saved: "Saved in this browser", problem: editor.problem ?? "" }[editor.status];

  return (
    <div className="editor">
      <div className="editor-bar">
        <Link href="/boards" className="icon-button" aria-label="All boards" title="All boards"><ArrowLeft size={18} aria-hidden /></Link>
        <h1>{board.name}</h1>
        <button type="button" className="icon-button" aria-label="Rename board" title="Rename" onClick={() => setRenaming(true)}><Pencil size={15} aria-hidden /></button>
        <span role="status" className={editor.status === "problem" ? "save-status error" : "save-status"}>{status}</span>
        {editor.status === "problem" && <button type="button" onClick={editor.save}>Try again</button>}
        <span className="editor-tools">
          <button type="button" className="icon-button" aria-label="Undo" title="Undo (Ctrl+Z)" disabled={!editor.canUndo} onClick={editor.undo}><Undo2 size={18} aria-hidden /></button>
          <button type="button" className="icon-button" aria-label="Redo" title="Redo (Ctrl+Shift+Z)" disabled={!editor.canRedo} onClick={editor.redo}><Redo2 size={18} aria-hidden /></button>
          <button type="button" className="icon-button" aria-label="Zoom out" title="Zoom out" onClick={() => canvas.current?.zoomBy(1 / 1.25)}><Minus size={18} aria-hidden /></button>
          <button type="button" className="icon-button" aria-label="Fit board to screen" title="Fit to screen" onClick={() => canvas.current?.fit()}><Maximize size={16} aria-hidden /></button>
          <button type="button" className="icon-button" aria-label="Zoom in" title="Zoom in" onClick={() => canvas.current?.zoomBy(1.25)}><Plus size={18} aria-hidden /></button>
          <button type="button" className="primary" onClick={() => void download()}><Download size={16} aria-hidden /> Download</button>
        </span>
      </div>

      <div className="editor-rail" role="group" aria-label="Add to board">
        {PANELS.map(([id, label, Icon]) => (
          <button key={id} type="button" aria-pressed={panel === id} onClick={() => setPanel(id)}><Icon size={20} aria-hidden />{label}</button>
        ))}
      </div>

      <section className="editor-panel" aria-label={PANELS.find(([id]) => id === panel)![1]}>
        {/* Kept in place so a search isn't lost when looking at another panel. */}
        <div hidden={panel !== "images"}>
          <ImagePanel library={library} workspaceId={board.workspaceId} found={found} onFound={setFound} onAdd={addImage} />
        </div>
        {panel === "text" && (
          <div className="text-choices">
            <button type="button" className="as-heading" onClick={() => addText("A lovely title", "serif", unit * 0.1)}>Add a title</button>
            <button type="button" className="as-subheading" onClick={() => addText("Something to look forward to", "serif", unit * 0.045)}>Add a line</button>
            <button type="button" onClick={() => addText("Write a few words here.", "sans", unit * 0.028)}>Add small text</button>
            <button type="button" className="as-note" onClick={() => add(300, 300, (placed) => ({ ...placed, type: "note", text: "Remember this", color: "#efdc9c" }))}>Add a sticky note</button>
            <p className="muted">Double-click words on the board to change them.</p>
          </div>
        )}
        {panel === "shapes" && (
          <ul className="shape-choices">
            {(["rectangle", "ellipse"] as const).map((shape) => (
              <li key={shape}>
                <button type="button" aria-label={shape === "ellipse" ? "Add circle" : "Add rectangle"} title={shape === "ellipse" ? "Circle" : "Rectangle"}
                  onClick={() => add(Math.round(unit * 0.3), Math.round(unit * 0.3), (placed) => ({ ...placed, type: "shape", shape, color: "#ead8c9" }))}>
                  <svg viewBox="0 0 100 100" aria-hidden>{shape === "ellipse" ? <circle cx="50" cy="50" r="42" /> : <rect x="8" y="8" width="84" height="84" />}</svg>
                </button>
              </li>
            ))}
            {STICKERS.map((s) => (
              <li key={s.id}>
                <button type="button" aria-label={`Add ${s.label.toLowerCase()}`} title={s.label}
                  onClick={() => add(Math.round(unit * 0.16), Math.round(unit * 0.16), (placed) => ({ ...placed, type: "sticker", sticker: s.id, color: "#754a35" }))}>
                  <svg viewBox="0 0 100 100" aria-hidden><path d={s.path} /></svg>
                </button>
              </li>
            ))}
          </ul>
        )}
        {panel === "background" && (
          <>
            <ColorField label="Colour" value={background.color} onChange={(color) => edit((c) => ({ ...c, background: { ...c.background, color } }), burst("background"))} />
            <label className="check">
              <input type="checkbox" checked={background.pattern === "dots"}
                onChange={(e) => { const pattern = e.target.checked ? "dots" : "plain"; edit((c) => ({ ...c, background: { ...c.background, pattern } })); }} /> Dotted paper
            </label>
          </>
        )}
      </section>

      <div className="editor-stage">
        {ready && (
          <Canvas ref={canvas} board={board} elements={elements} background={background} images={images} selected={ids} onSelect={setPicked}
            editElements={editElements} lockRatio={selected.some((e) => e.type === "image" || e.type === "sticker")}
            onDropFiles={(files, at) => void dropFiles(files, at)}
            onDropImage={(id, at) => {
              const image = found.find((i) => i.id === id) ?? library.images[id];
              if (image) addImage(image, at);
            }} />
        )}
        {ready && elements.length === 0 && <p className="stage-hint">Click a picture to add it, or drag it here.</p>}
        <p role="status" className="stage-message">{message}</p>
      </div>

      <aside className="editor-side" aria-label="Selected item and layers">
        {selected.length > 0 && (
          <section>
            <div className="side-heading">
              <h2>{selected.length === 1 ? labelOf(selected[0], images) : `${selected.length} items`}</h2>
              <button type="button" className="icon-button" aria-label="Duplicate" title="Duplicate (Ctrl+D)" onClick={duplicate}><Copy size={16} aria-hidden /></button>
              <button type="button" className="icon-button" aria-label="Delete" title="Delete" disabled={!movable.length} onClick={remove}><Trash2 size={16} aria-hidden /></button>
            </div>
            <Inspector selected={selected} change={(change, step) => editElements(ids, (e) => fitText(change(e)), step ? burst(step) : null)} />
          </section>
        )}
        <section>
          <h2>Layers</h2>
          {elements.length === 0 && <p className="muted">Things you add appear here.</p>}
          <ol className="layers">
            {elements.map((e, i) => ({ e, i })).reverse().map(({ e, i }) => {
              const label = labelOf(e, images);
              return (
                <li key={e.id} data-hidden={e.hidden || undefined}>
                  <button type="button" className="layer-name" title={label} aria-pressed={ids.includes(e.id)}
                    onClick={(event) => setPicked(!event.shiftKey ? [e.id] : ids.includes(e.id) ? ids.filter((id) => id !== e.id) : [...ids, e.id])}>{label}</button>
                  <button type="button" className="icon-button" aria-label={`Move ${label} forward`} title="Forward" disabled={i === elements.length - 1} onClick={() => reorder(e.id, 1)}><ArrowUp size={14} aria-hidden /></button>
                  <button type="button" className="icon-button" aria-label={`Move ${label} back`} title="Back" disabled={i === 0} onClick={() => reorder(e.id, -1)}><ArrowDown size={14} aria-hidden /></button>
                  <button type="button" className="icon-button" aria-label={`${e.locked ? "Unlock" : "Lock"} ${label}`} title={e.locked ? "Unlock" : "Lock"}
                    onClick={() => editElements([e.id], (old) => ({ ...old, locked: !old.locked }))}>{e.locked ? <Lock size={14} aria-hidden /> : <LockOpen size={14} aria-hidden />}</button>
                  <button type="button" className="icon-button" aria-label={`${e.hidden ? "Show" : "Hide"} ${label}`} title={e.hidden ? "Show" : "Hide"}
                    onClick={() => editElements([e.id], (old) => ({ ...old, hidden: !old.hidden }))}>{e.hidden ? <EyeOff size={14} aria-hidden /> : <Eye size={14} aria-hidden />}</button>
                </li>
              );
            })}
          </ol>
        </section>
      </aside>

      {renaming && (
        <FormDialog title="Rename board" submitLabel="Save" onClose={() => setRenaming(false)} change={(l, form) => renameBoard(l, board.id, nameFrom(form))} onDone={() => {}}>
          <NameField defaultValue={board.name} />
        </FormDialog>
      )}
    </div>
  );
}

/** Quick repeats of the same change share a name, so they undo together. */
const burst = (name: string) => `${name}-${Math.floor(Date.now() / 1500)}`;
