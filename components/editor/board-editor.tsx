"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowDown, ArrowLeft, ArrowUp, Copy, Download, Frame, Hand, Images, Maximize, Minus, MousePointer2, PaintBucket,
  Pencil, Plus, Redo2, Scissors, Shapes, SlidersHorizontal, Sticker, StickyNote, Trash2, Type, Undo2, Users, X,
} from "lucide-react";
import { FormDialog, NameField, nameFrom } from "@/components/dialog";
import Canvas, { type CanvasControls } from "@/components/editor/canvas";
import { ColorField } from "@/components/editor/fields";
import { ImagePanel } from "@/components/editor/image-panel";
import { Inspector } from "@/components/editor/inspector";
import { fitText, loadFonts } from "@/components/editor/text";
import { useBoard } from "@/components/editor/use-board";
import { Layers } from "@/components/editor/layers";
import { Menu } from "@/components/menu";
import { Parts } from "@/components/parts";
import { renameBoard } from "@/lib/boards";
import { elementLabel } from "@/lib/element-label";
import { FRAMES } from "@/lib/frames";
import { materialParts, MATERIALS, PAPERS, paperParts } from "@/lib/materials";
import { UserError } from "@/lib/names";
import { pictureToPdf } from "@/lib/pdf";
import { isOneOf, useRemembered } from "@/lib/remember";
import { STICKERS } from "@/lib/stickers";
import type { Board, BoardElement, FontName, ImageAsset, Library } from "@/lib/types";
import { saveUpload } from "@/lib/uploads";
import "./editor.css";

const PANELS = [
  ["images", "Images", Images],
  ["text", "Text", Type],
  ["notes", "Notes", StickyNote],
  ["stickers", "Stickers", Sticker],
  ["shapes", "Shapes", Shapes],
  ["frames", "Frames", Frame],
  ["materials", "Paper & tape", Scissors],
  ["background", "Background", PaintBucket],
] as const;
const NOTE_COLORS = ["#efdc9c", "#e5b9ae", "#c5d0bd", "#c3d3de", "#fffdf9"];
const onOff = isOneOf("on", "off");

type Point = { x: number; y: number };

export default function BoardEditor({ board, library, startWith }: {
  board: Board;
  library: Library;
  /** An item to select on opening, for links from the Yearbook. */
  startWith: string | null;
}) {
  const editor = useBoard(board, library.images);
  const { elements, background, images, edit, editElements } = editor;
  const canvas = useRef<CanvasControls>(null);
  const [ready, setReady] = useState(false);
  const [panel, setPanel] = useState<(typeof PANELS)[number][0]>("images");
  const [picked, setPicked] = useState<string[]>(startWith ? [startWith] : []);
  const [found, setFound] = useState<ImageAsset[]>([]);
  const [source, setSource] = useState(library.saved.length ? "saved" : "search");
  const [renaming, setRenaming] = useState(false);
  const [hand, setHand] = useState(false);
  const [lockRatio, setLockRatio] = useState(true);
  const [snap, setSnap] = useRemembered<"on" | "off">("vow:editor:snap", "on", onOff);
  const [grid, setGrid] = useRemembered<"on" | "off">("vow:editor:grid", "off", onOff);
  // On phones the panels slide over the board, one at a time.
  const [sheet, setSheet] = useState<"panel" | "side" | null>(null);
  const upload = useRef<HTMLInputElement>(null);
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
    setHand(false);
    setSheet(null);
  }

  function addImage(image: ImageAsset, at?: Point) {
    editor.addImage(image);
    const scale = Math.min((board.width * 0.42) / image.width, (board.height * 0.42) / image.height);
    add(Math.round(image.width * scale), Math.round(image.height * scale), (placed) => ({ ...placed, type: "image", imageId: image.id }), at);
  }

  async function dropFiles(files: File[], at?: Point) {
    if (!files.length) return;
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
  function addText(text: string, font: FontName, size: number) {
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

  function moveTo(id: string, to: number) {
    edit((c) => {
      const from = c.elements.findIndex((e) => e.id === id);
      if (from < 0 || to < 0 || to >= c.elements.length || from === to) return c;
      const next = [...c.elements];
      next.splice(to, 0, ...next.splice(from, 1));
      return { ...c, elements: next };
    });
  }
  const reorder = (id: string, by: 1 | -1) => moveTo(id, elements.findIndex((e) => e.id === id) + by);

  async function download(kind: "PNG" | "PDF") {
    const failed = "The picture couldn’t be made. Wait for the images to load, then try again.";
    let blob = await canvas.current?.picture(kind === "PDF" ? "image/jpeg" : "image/png").catch(() => null);
    if (blob && kind === "PDF") blob = pictureToPdf(new Uint8Array(await blob.arrayBuffer()), board.width, board.height);
    if (!blob) return setMessage(failed);
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${board.name.replace(/[\\/:*?"<>|]/g, "-")}.${kind.toLowerCase()}`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    setMessage(`Downloaded a ${kind} of your board.`);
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
    } else if (key === "v") setHand(false);
    else if (key === "h") setHand(true);
    else if (key === "delete" || key === "backspace") remove();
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

  const myCollections = library.collections.filter((c) => c.workspaceId === board.workspaceId && c.imageIds.length > 0);
  const status = { saving: "Saving…", saved: "Saved in this browser", problem: editor.problem ?? "" }[editor.status];

  return (
    <div className="editor" data-sheet={sheet ?? undefined}>
      <div className="editor-bar">
        <Link href="/boards" className="icon-button" aria-label="All boards" title="All boards"><ArrowLeft size={18} aria-hidden /></Link>
        <Link href={`/workspaces/${board.workspaceId}`} className="editor-crumb">{library.workspaces.find((w) => w.id === board.workspaceId)?.name}</Link>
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
          <Link href={`/rooms?board=${board.id}`} className="button share-link"><Users size={16} aria-hidden /> Share in a Room</Link>
          <Menu label="Download" className="download-menu" button={<><Download size={16} aria-hidden /> Download</>}>
            <button type="button" onClick={() => void download("PNG")}>Picture (PNG)</button>
            <button type="button" onClick={() => void download("PDF")}>Document (PDF)</button>
          </Menu>
        </span>
      </div>

      <div className="editor-rail" role="group" aria-label="Tools">
        <button type="button" aria-label="Select and move" title="Select and move (V)" aria-pressed={!hand} onClick={() => setHand(false)}><MousePointer2 size={20} aria-hidden />Select</button>
        <button type="button" aria-label="Move around the board" title="Move around (H, or hold Space)" aria-pressed={hand} onClick={() => setHand(true)}><Hand size={20} aria-hidden />Hand</button>
        <span className="rail-line" aria-hidden />
        {PANELS.map(([id, label, Icon]) => (
          <button key={id} type="button" aria-pressed={panel === id} onClick={() => { setPanel(id); setSheet(sheet === "panel" && panel === id ? null : "panel"); }}><Icon size={20} aria-hidden />{label}</button>
        ))}
        <button type="button" className="rail-side" aria-pressed={sheet === "side"} onClick={() => setSheet(sheet === "side" ? null : "side")}><SlidersHorizontal size={20} aria-hidden />Layers</button>
      </div>

      <section className="editor-panel" aria-label={PANELS.find(([id]) => id === panel)![1]}>
        <button type="button" className="icon-button sheet-close" aria-label="Close panel" onClick={() => setSheet(null)}><X size={18} aria-hidden /></button>
        {/* Kept in place so a search isn't lost when looking at another panel. */}
        <div hidden={panel !== "images"}>
          <ImagePanel library={library} workspaceId={board.workspaceId} source={source} onSource={setSource} found={found} onFound={setFound} onAdd={addImage} />
        </div>
        {panel === "text" && (
          <div className="text-choices">
            <button type="button" className="as-heading" onClick={() => addText("A lovely title", "serif", unit * 0.1)}>Add a title</button>
            <button type="button" className="as-subheading" onClick={() => addText("Something to look forward to", "serif", unit * 0.045)}>Add a line</button>
            <button type="button" onClick={() => addText("Write a few words here.", "sans", unit * 0.028)}>Add small text</button>
            <button type="button" className="as-hand" onClick={() => addText("written by hand", "hand", unit * 0.06)}>Add handwriting</button>
            <p className="muted">Double-click words on the board to change them.</p>
          </div>
        )}
        {panel === "notes" && (
          <ul className="note-choices">
            {NOTE_COLORS.flatMap((color) => (["plain", "lined"] as const).map((paper) => (
              <li key={color + paper}>
                <button type="button" aria-label={`Add a ${paper} note, ${NOTE_COLORS.indexOf(color) + 1}`} title={`${paper === "plain" ? "Plain" : "Lined"} note`} style={{ background: color }}
                  onClick={() => add(300, 300, (placed) => ({ ...placed, type: "note", text: "Remember this", color, paper, font: "hand" }))}>
                  {paper === "lined" && <svg viewBox="0 0 120 120" aria-hidden><Parts parts={paperParts("lined", 120, 120, 14)} /></svg>}
                </button>
              </li>
            )))}
          </ul>
        )}
        {panel === "stickers" && (
          <ul className="shape-choices">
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
        {panel === "frames" && (
          <>
            <p className="muted">{selected.some((e) => e.type === "image") ? "Choose a frame for the selected photo." : "Select a photo on the board first, then choose its frame."}</p>
            <ul className="frame-choices">
              {FRAMES.map((f) => (
                <li key={f.id}>
                  <button type="button" disabled={!selected.some((e) => e.type === "image")} aria-pressed={selected.some((e) => e.type === "image" && (e.frame ?? "none") === f.id)}
                    onClick={() => editElements(ids, (e) => (e.type === "image" ? { ...e, frame: f.id } : e))}><span className={`frame-sample ${f.id}`} aria-hidden />{f.label}</button>
                </li>
              ))}
            </ul>
          </>
        )}
        {panel === "materials" && (
          <ul className="material-choices">
            {MATERIALS.map((m) => {
              const width = Math.round(unit * m.width), height = Math.round(unit * m.height);
              return (
                <li key={m.id}>
                  <button type="button" aria-label={`Add ${m.label.toLowerCase()}`} onClick={() => add(width, height, (placed) => ({ ...placed, type: "material", material: m.id, color: m.color }))}>
                    <svg viewBox={`0 0 ${m.width * 800} ${m.height * 800}`} aria-hidden><Parts parts={materialParts(m.id, m.width * 800, m.height * 800, m.color)} /></svg>
                    {m.label}
                  </button>
                </li>
              );
            })}
          </ul>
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
          </ul>
        )}
        {panel === "background" && (
          <>
            <ColorField label="Colour" value={background.color} onChange={(color) => edit((c) => ({ ...c, background: { ...c.background, color } }), burst("background"))} />
            <fieldset className="paper-choices">
              <legend>Paper</legend>
              {PAPERS.map((p) => (
                <button key={p.id} type="button" aria-pressed={background.pattern === p.id} onClick={() => edit((c) => ({ ...c, background: { ...c.background, pattern: p.id } }))}>
                  <svg viewBox="0 0 160 100" aria-hidden><Parts parts={paperParts(p.id, 160, 100, 22)} /></svg>{p.label}
                </button>
              ))}
            </fieldset>
          </>
        )}
      </section>

      <div className="editor-stage">
        {ready && (
          <Canvas ref={canvas} board={board} elements={elements} background={background} images={images} selected={ids} onSelect={setPicked}
            editElements={editElements} lockRatio={lockRatio} hand={hand} snap={snap === "on"} grid={grid === "on"}
            onDropFiles={(files, at) => void dropFiles(files, at)}
            onDropImage={(id, at) => {
              const image = found.find((i) => i.id === id) ?? library.images[id];
              if (image) addImage(image, at);
            }} />
        )}
        {ready && elements.length === 0 && (
          <div className="stage-hint">
            <p>What’s this board about?</p>
            <span>Click a picture to add it, or drag it here.</span>
            <div className="button-row">
              <button type="button" onClick={() => { setPanel("images"); setSource("search"); setSheet("panel"); }}>Browse Discover</button>
              {library.saved.length > 0 && <button type="button" onClick={() => { setPanel("images"); setSource("saved"); setSheet("panel"); }}>Use Saved</button>}
              {myCollections.length > 0 && <button type="button" onClick={() => { setPanel("images"); setSource(myCollections[0].id); setSheet("panel"); }}>Use a collection</button>}
              <button type="button" onClick={() => upload.current?.click()}>Upload</button>
            </div>
          </div>
        )}
        <input ref={upload} type="file" accept="image/*" multiple hidden aria-label="Upload photos to the board"
          onChange={(e) => { void dropFiles([...(e.target.files ?? [])]); e.target.value = ""; }} />
        {selected.length > 0 && (
          <div className="selected-bar" role="group" aria-label="Selected item">
            <button type="button" className="icon-button" aria-label="Edit this item" onClick={() => setSheet("side")}><SlidersHorizontal size={18} aria-hidden /></button>
            <button type="button" className="icon-button" aria-label="Make a copy" onClick={duplicate}><Copy size={18} aria-hidden /></button>
            {ids.length === 1 && <button type="button" className="icon-button" aria-label="Bring forward" onClick={() => reorder(ids[0], 1)}><ArrowUp size={18} aria-hidden /></button>}
            {ids.length === 1 && <button type="button" className="icon-button" aria-label="Send back" onClick={() => reorder(ids[0], -1)}><ArrowDown size={18} aria-hidden /></button>}
            <button type="button" className="icon-button" aria-label="Remove" disabled={!movable.length} onClick={remove}><Trash2 size={18} aria-hidden /></button>
          </div>
        )}
        <p role="status" className="stage-message">{message}</p>
      </div>

      <aside className="editor-side" aria-label="Selected item and layers">
        <button type="button" className="icon-button sheet-close" aria-label="Close panel" onClick={() => setSheet(null)}><X size={18} aria-hidden /></button>
        {selected.length === 0 && (
          <section className="board-settings">
            <h2>This board</h2>
            <p className="muted">{board.width} × {board.height}, {elements.length} {elements.length === 1 ? "item" : "items"}</p>
            <label className="check"><input type="checkbox" checked={snap === "on"} onChange={(e) => setSnap(e.target.checked ? "on" : "off")} /> Snap into line</label>
            <label className="check"><input type="checkbox" checked={grid === "on"} onChange={(e) => setGrid(e.target.checked ? "on" : "off")} /> Show a grid</label>
          </section>
        )}
        {selected.length > 0 && (
          <section>
            <div className="side-heading">
              <h2>{selected.length === 1 ? elementLabel(selected[0], images) : `${selected.length} items`}</h2>
              <button type="button" className="icon-button" aria-label="Duplicate" title="Duplicate (Ctrl+D)" onClick={duplicate}><Copy size={16} aria-hidden /></button>
              <button type="button" className="icon-button" aria-label="Delete" title="Delete" disabled={!movable.length} onClick={remove}><Trash2 size={16} aria-hidden /></button>
            </div>
            <Inspector selected={selected} lockRatio={lockRatio} onLockRatio={setLockRatio} change={(change, step) => editElements(ids, (e) => fitText(change(e)), step ? burst(step) : null)} />
          </section>
        )}
        <Layers elements={elements} images={images} selected={ids} onSelect={setPicked} onMove={moveTo} onChange={(id, change) => editElements([id], change)} />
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
