"use client";

import Link from "next/link";
import { Fragment, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import {
  ArrowDown, ArrowLeft, ArrowUp, ChevronDown, Copy, Download, Grid3x3, Hand, Images, Layers as LayersIcon, Magnet, Maximize, Minus, MousePointer2,
  PaintBucket, Pencil, Plus, Redo2, Scissors, Shapes, SlidersHorizontal, Star, StickyNote, Trash2, Type, Undo2, Users, X,
} from "lucide-react";
import { FormDialog, NameField, nameFrom } from "@/components/dialog";
import Canvas, { type CanvasControls } from "@/components/editor/canvas";
import { ColorField } from "@/components/editor/fields";
import { ImagePanel } from "@/components/editor/image-panel";
import { Inspector } from "@/components/editor/inspector";
import { fitText, loadFonts } from "@/components/editor/text";
import { useBoard, type Editor } from "@/components/editor/use-board";
import { Layers } from "@/components/editor/layers";
import { Menu } from "@/components/menu";
import { StickerPicker } from "@/components/stickers/sticker-picker";
import { Parts } from "@/components/parts";
import { renameBoard } from "@/lib/boards";
import { elementLabel } from "@/lib/element-label";
import { FONTS } from "@/lib/fonts";
import { FRAMES } from "@/lib/frames";
import { countKept } from "@/lib/images/used";
import { materialParts, MATERIALS, PAPERS, paperParts } from "@/lib/materials";
import { UserError } from "@/lib/names";
import { pictureToPdf } from "@/lib/pdf";
import { isOneOf, useRemembered } from "@/lib/remember";
import { SHAPES } from "@/lib/shapes";
import type { PhotoSticker } from "@/lib/stickers";
import type { Board, BoardElement, FontName, ImageAsset, Library } from "@/lib/types";
import { saveUpload } from "@/lib/uploads";
import "./editor.css";

/** A photo in a frame, with room to write under it. */
const Polaroid = () => (
  <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
    <rect x="3.500" y="2.500" width="17" height="19" rx="2" /><rect x="7" y="6" width="10" height="9" rx="1" />
  </svg>
);

/** The tools that open a choice of things, in the order they sit in the bar. */
const PANELS = [
  ["images", "Images", <Images key="i" size={21} aria-hidden />, "starts"],
  ["text", "Text", <Type key="i" size={21} aria-hidden />, ""],
  ["notes", "Notes", <StickyNote key="i" size={21} aria-hidden />, ""],
  ["stickers", "Stickers", <Star key="i" size={21} aria-hidden />, ""],
  ["shapes", "Shapes", <Shapes key="i" size={21} aria-hidden />, "starts"],
  ["frames", "Frames", <Polaroid key="i" />, ""],
  ["materials", "Paper & tape", <Scissors key="i" size={21} aria-hidden />, ""],
  ["background", "Background", <PaintBucket key="i" size={21} aria-hidden />, ""],
] as const;
type PanelName = (typeof PANELS)[number][0];
/** The images sit in a card at the side, so on wide screens they can stay open while pictures are added. */
const isWide = () => innerWidth > 900;
const NOTE_COLORS = ["#ffdf6b", "#ffa9cb", "#bfe0c4", "#b4cdf6", "#ffffff"];
/** How big each font starts, as a share of the board, in the same order as FONTS. */
const TEXT_SIZES = [0.1, 0.028, 0.06, 0.09, 0.09, 0.09, 0.09, 0.11, 0.045, 0.08, 0.07, 0.11, 0.07];
const onOff = isOneOf("on", "off");

type Point = { x: number; y: number };

/** One of your own boards. */
export default function BoardEditor({ board, library, startWith }: {
  board: Board;
  library: Library;
  /** An item to select on opening, for links from the Yearbook. */
  startWith: string | null;
}) {
  const editor = useBoard(board, library.images);
  const [renaming, setRenaming] = useState(false);
  return (
    <EditorScreen board={board} library={library} editor={editor} startWith={startWith}
      status={{ saving: "Saving…", saved: "Saved in this browser", problem: editor.problem ?? "" }[editor.status]}
      start={<>
        <Link href="/boards?all" className="icon-button" aria-label="All boards" title="All boards"><ArrowLeft size={18} aria-hidden /></Link>
        <h1>{board.name}</h1>
        <button type="button" className="icon-button" aria-label="Rename board" title="Rename" onClick={() => setRenaming(true)}><Pencil size={15} aria-hidden /></button>
      </>}
      actions={<Link href={`/rooms?board=${board.id}`} className="button share-link"><Users size={16} aria-hidden /> Make it with friends</Link>}>
      {renaming && (
        <FormDialog title="Rename board" submitLabel="Save" onClose={() => setRenaming(false)} change={(l, form) => renameBoard(l, board.id, nameFrom(form))} onDone={() => {}}>
          <NameField defaultValue={board.name} />
        </FormDialog>
      )}
    </EditorScreen>
  );
}

/** The whole editor. Your own boards and a room's live board both use it, and differ only in where the work is kept. */
export function EditorScreen({ board, library, editor, startWith = null, start, status, actions, children }: {
  board: Board;
  library: Library;
  editor: Editor;
  startWith?: string | null;
  /** The left end of the top bar: the way back, and the name. */
  start: ReactNode;
  status: ReactNode;
  /** What sits beside Download. */
  actions: ReactNode;
  /** Windows that open over the editor. */
  children?: ReactNode;
}) {
  const { elements, background, images, edit, editElements } = editor;
  const canvas = useRef<CanvasControls>(null);
  const [ready, setReady] = useState(false);
  const [panel, setPanel] = useState<PanelName | null>(null);
  // Where the open panel's button is, so the panel can sit above it.
  const [panelAt, setPanelAt] = useState(0);
  const [picked, setPicked] = useState<string[]>(startWith ? [startWith] : []);
  const [found, setFound] = useState<ImageAsset[]>([]);
  const [source, setSource] = useState(library.saved.length ? "saved" : "search");
  const [paperColor, setPaperColor] = useState<string | null>(null);
  const [shapeColor, setShapeColor] = useState("#b4cdf6");
  const [hand, setHand] = useState(false);
  const [lockRatio, setLockRatio] = useState(true);
  const [snap, setSnap] = useRemembered<"on" | "off">("vow:editor:snap", "on", onOff);
  const [grid, setGrid] = useRemembered<"on" | "off">("vow:editor:grid", "off", onOff);
  // Closed until someone wants it, so the board gets the space.
  const [side, setSide] = useRemembered<"on" | "off">("vow:editor:side", "off", onOff);
  // On phones the layers slide over the board instead.
  const [sideSheet, setSideSheet] = useState(false);
  const upload = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    void loadFonts().then(() => setReady(true));
  }, []);

  // Undo can remove something that was selected.
  const selected = elements.filter((e) => picked.includes(e.id));
  const ids = selected.map((e) => e.id);
  const movable = selected.filter((e) => !e.locked).map((e) => e.id);

  function openPanel(name: PanelName, button?: HTMLElement) {
    if (button) {
      const stage = button.closest(".editor-stage")!.getBoundingClientRect(), at = button.getBoundingClientRect();
      setPanelAt(Math.round(at.left + at.width / 2 - stage.left));
    }
    setPanel(button && panel === name ? null : name);
    setSideSheet(false);
  }

  /** Adds an item around a point, or round the middle in a widening swirl, so new items don't hide each other. */
  function add(width: number, height: number, make: (placed: Omit<BoardElement, "type">) => BoardElement, at?: Point) {
    const id = crypto.randomUUID();
    edit((c) => {
      const n = c.elements.length, turn = n * 2.4, far = n ? Math.min(board.width, board.height) * (0.1 + 0.055 * (n % 5)) : 0;
      const centre = at ?? { x: board.width / 2 + Math.cos(turn) * far * 1.25, y: board.height / 2 + Math.sin(turn) * far };
      const element = fitText(make({
        id, x: Math.round(centre.x - width / 2), y: Math.round(centre.y - height / 2), width, height,
        rotation: 0, opacity: 1, locked: false, hidden: false,
      }));
      return { ...c, elements: [...c.elements, element] };
    });
    setPicked([id]);
    setHand(false);
    setSideSheet(false);
    setPanel((open) => (open === "images" && isWide() ? open : null));
  }

  function addImage(image: ImageAsset, at?: Point, share = 0.42) {
    editor.addImage(image);
    countKept([image]);
    const scale = Math.min((board.width * share) / image.width, (board.height * share) / image.height);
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

  function addSticker(sticker: PhotoSticker) {
    const scale = (unit * 0.24) / Math.max(sticker.width, sticker.height);
    add(Math.round(sticker.width * scale), Math.round(sticker.height * scale), (placed) => ({ ...placed, type: "sticker", sticker: sticker.id, color: "#ffffff" }));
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
    else if (key === "escape") panel ? setPanel(null) : setPicked([]);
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

  return (
    <div className="editor" data-side={side} data-side-sheet={sideSheet || undefined}>
      <div className="editor-bar">
        {start}
        <span role="status" className={editor.status === "problem" ? "save-status error" : "save-status"}>{status}</span>
        {editor.status === "problem" && <button type="button" onClick={editor.save}>Try again</button>}
        <span className="editor-tools">
          <button type="button" className="icon-button" aria-label="Undo" title="Undo (Ctrl+Z)" disabled={!editor.canUndo} onClick={editor.undo}><Undo2 size={18} aria-hidden /></button>
          <button type="button" className="icon-button" aria-label="Redo" title="Redo (Ctrl+Shift+Z)" disabled={!editor.canRedo} onClick={editor.redo}><Redo2 size={18} aria-hidden /></button>
          <button type="button" className="icon-button" aria-label="Zoom out" title="Zoom out" onClick={() => canvas.current?.zoomBy(1 / 1.25)}><Minus size={18} aria-hidden /></button>
          <button type="button" className="icon-button" aria-label="Fit board to screen" title="Fit to screen" onClick={() => canvas.current?.fit()}><Maximize size={16} aria-hidden /></button>
          <button type="button" className="icon-button" aria-label="Zoom in" title="Zoom in" onClick={() => canvas.current?.zoomBy(1.25)}><Plus size={18} aria-hidden /></button>
          {actions}
          <Menu label="Download" className="download-menu" button={<><Download size={16} aria-hidden /> Download</>}>
            <button type="button" onClick={() => void download("PNG")}>Picture (PNG)</button>
            <button type="button" onClick={() => void download("PDF")}>Document (PDF)</button>
          </Menu>
        </span>
      </div>

      <div className="editor-stage">
        {ready && (
          <Canvas ref={canvas} board={board} elements={elements} background={background} images={images} selected={ids} onSelect={setPicked}
            editElements={editElements} lockRatio={lockRatio} hand={hand} snap={snap === "on"} grid={grid === "on"} covered={panel === "images" ? 304 : 0}
            onDropFiles={(files, at) => void dropFiles(files, at)}
            onDropImage={(id, at) => {
              const image = found.find((i) => i.id === id) ?? library.images[id];
              if (image) addImage(image, at);
            }}>
            {elements.length === 0 && (
              <div className="stage-hint">
                <p>What’s this board about?</p>
                <span>Pick some pictures to start, or drop your own here.</span>
                <div className="button-row">
                  <button type="button" onClick={() => { setSource("search"); openPanel("images"); }}>Browse Discover</button>
                  {library.saved.length > 0 && <button type="button" onClick={() => { setSource("saved"); openPanel("images"); }}>Use Saved</button>}
                  {myCollections.length > 0 && <button type="button" onClick={() => { setSource(myCollections[0].id); openPanel("images"); }}>Use a collection</button>}
                  <button type="button" onClick={() => upload.current?.click()}>Upload</button>
                </div>
              </div>
            )}
          </Canvas>
        )}
        <input ref={upload} type="file" accept="image/*" multiple hidden aria-label="Upload photos to the board"
          onChange={(e) => { void dropFiles([...(e.target.files ?? [])]); e.target.value = ""; }} />
        {selected.length > 0 && (
          <div className="selected-bar" role="group" aria-label="Selected item">
            <button type="button" className="icon-button" aria-label="Edit this item" title="Edit" onClick={() => { setPanel(null); setSideSheet(true); setSide("on"); }}><SlidersHorizontal size={18} aria-hidden /></button>
            <button type="button" className="icon-button" aria-label="Make a copy" title="Copy" onClick={duplicate}><Copy size={18} aria-hidden /></button>
            {ids.length === 1 && <button type="button" className="icon-button" aria-label="Bring forward" title="Bring forward" onClick={() => reorder(ids[0], 1)}><ArrowUp size={18} aria-hidden /></button>}
            {ids.length === 1 && <button type="button" className="icon-button" aria-label="Send back" title="Send back" onClick={() => reorder(ids[0], -1)}><ArrowDown size={18} aria-hidden /></button>}
            <button type="button" className="icon-button" aria-label="Remove" title="Remove" disabled={!movable.length} onClick={remove}><Trash2 size={18} aria-hidden /></button>
          </div>
        )}
        <p role="status" className="stage-message">{message}</p>
        <section className="editor-panel" data-panel={panel ?? undefined} hidden={!panel} aria-label={PANELS.find(([id]) => id === panel)?.[1]} style={{ "--at": `${panelAt}px` } as CSSProperties}>
          <div className="panel-top"><h2>{PANELS.find(([id]) => id === panel)?.[1]}</h2><button type="button" className="icon-button" aria-label="Close panel" onClick={() => setPanel(null)}><X size={18} aria-hidden /></button></div>
          {/* Kept in place so a search isn't lost when looking at another panel. */}
          <div hidden={panel !== "images"}>
            <ImagePanel library={library} workspaceId={board.workspaceId} source={source} onSource={setSource} found={found} onFound={setFound} onAdd={(image) => addImage(image)} />
          </div>
          {panel === "text" && (
            <div className="text-choices">
              {FONTS.map((f, i) => (
                <button key={f.id} type="button" aria-label={`Add ${f.label.toLowerCase()} words`} onClick={() => addText(f.sample, f.id, unit * TEXT_SIZES[i])}>
                  <span style={{ fontFamily: `var(--font-${f.id})` }}>{f.sample}</span><small>{f.label}</small>
                </button>
              ))}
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
          {panel === "stickers" && <StickerPicker library={library} onPick={addSticker} onMine={(image) => addImage(image, undefined, 0.24)} />}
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
            <>
              <ColorField label="Colour" value={paperColor ?? ""} onChange={(color) => {
                setPaperColor(color);
                // Whatever paper or tape is selected changes too.
                const papers = selected.filter((e) => e.type === "material" && !e.locked).map((e) => e.id);
                if (papers.length) editElements(papers, (e) => (e.type === "material" ? { ...e, color } : e), burst("paper"));
              }} />
              {paperColor && <button type="button" className="own-colours" onClick={() => setPaperColor(null)}>Back to their own colours</button>}
              <ul className="material-choices">
                {MATERIALS.map((m) => {
                  const width = Math.round(unit * m.width), height = Math.round(unit * m.height), color = paperColor ?? m.color;
                  return (
                    <li key={m.id}>
                      <button type="button" aria-label={`Add ${m.label.toLowerCase()}`} onClick={() => add(width, height, (placed) => ({ ...placed, type: "material", material: m.id, color }))}>
                        <svg viewBox={`0 0 ${m.width * 800} ${m.height * 800}`} aria-hidden><Parts parts={materialParts(m.id, m.width * 800, m.height * 800, color)} /></svg>
                        {m.label}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
          {panel === "shapes" && (
            <>
              <ColorField label="Colour" value={shapeColor} onChange={(color) => {
                setShapeColor(color);
                const shapes = selected.filter((e) => e.type === "shape" && !e.locked).map((e) => e.id);
                if (shapes.length) editElements(shapes, (e) => (e.type === "shape" ? { ...e, color } : e), burst("shape"));
              }} />
              <ul className="shape-choices" style={{ "--fill": shapeColor } as CSSProperties}>
                {SHAPES.map((s) => (
                  <li key={s.id}>
                    <button type="button" aria-label={`Add ${s.label.toLowerCase()}`} title={s.label}
                      onClick={() => add(Math.round(unit * 0.3), Math.round(unit * 0.3), (placed) => ({ ...placed, type: "shape", shape: s.id, color: shapeColor }))}>
                      <svg viewBox="0 0 100 100" aria-hidden>{s.path ? <path d={s.path} /> : s.id === "ellipse" ? <circle cx="50" cy="50" r="46" /> : <rect x="6" y="6" width="88" height="88" />}</svg>
                    </button>
                  </li>
                ))}
              </ul>
            </>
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
        <div className="tool-bar" role="group" aria-label="Tools">
          <button type="button" aria-label="Select and move" aria-pressed={!hand} onClick={() => setHand(false)}><MousePointer2 size={21} aria-hidden /><span className="tool-name" aria-hidden>Select <kbd>V</kbd></span></button>
          <button type="button" aria-label="Move around the board" aria-pressed={hand} onClick={() => setHand(true)}><Hand size={21} aria-hidden /><span className="tool-name" aria-hidden>Hand <kbd>H</kbd></span></button>
          {PANELS.map(([id, label, icon, group]) => (
            <Fragment key={id}>
              {group === "starts" && <span className="tool-line" aria-hidden />}
              <button type="button" aria-label={label} aria-expanded={panel === id} onClick={(e) => openPanel(id, e.currentTarget)}>
                {icon}<ChevronDown className="tool-more" size={13} aria-hidden /><span className="tool-name" aria-hidden>{label}</span>
              </button>
            </Fragment>
          ))}
          <span className="tool-line" aria-hidden />
          <span className="tool-switches">
            <button type="button" className="wide-only" aria-label="Layers and details" aria-pressed={side === "on"} onClick={() => setSide(side === "on" ? "off" : "on")}><LayersIcon size={19} aria-hidden /><span className="tool-name" aria-hidden>Layers</span></button>
            <button type="button" className="narrow-only" aria-label="Layers and details" aria-pressed={sideSheet} onClick={() => { setPanel(null); setSideSheet(!sideSheet); }}><LayersIcon size={19} aria-hidden /><span className="tool-name" aria-hidden>Layers</span></button>
            <button type="button" aria-label="Snap into line" aria-pressed={snap === "on"} onClick={() => setSnap(snap === "on" ? "off" : "on")}><Magnet size={19} aria-hidden /><span className="tool-name" aria-hidden>Snap</span></button>
            <button type="button" aria-label="Show a grid" aria-pressed={grid === "on"} onClick={() => setGrid(grid === "on" ? "off" : "on")}><Grid3x3 size={19} aria-hidden /><span className="tool-name" aria-hidden>Grid</span></button>
          </span>
        </div>
      </div>

      <aside className="editor-side" aria-label="Selected item and layers">
        <button type="button" className="icon-button sheet-close" aria-label="Close layers" onClick={() => setSideSheet(false)}><X size={18} aria-hidden /></button>
        {selected.length === 0 && (
          <section>
            <h2>This board</h2>
            <p className="muted">{board.width} × {board.height}, {elements.length} {elements.length === 1 ? "item" : "items"}</p>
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

      {children}
    </div>
  );
}

/** Quick repeats of the same change share a name, so they undo together. */
const burst = (name: string) => `${name}-${Math.floor(Date.now() / 1500)}`;
