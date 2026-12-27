"use client";

import Link from "next/link";
import type Konva from "konva";
import { Fragment, useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import {
  AlignStartVertical, ArrowDown, ArrowLeft, ArrowUp, ChevronDown, CircleHelp, Copy, Crop, Download, Ellipsis, Eraser, Grid3x3, Hand, Heart, Images, Layers as LayersIcon, Link2, Magnet, Maximize, Minus, MousePointer2,
  PaintBucket, PartyPopper, Pencil, Plus, Redo2, RefreshCw, Scissors, Shapes, SlidersHorizontal, Star, StickyNote, Trash2, Type, Undo2, Users, X,
} from "lucide-react";
import { confetti } from "@/components/cute";
import { FormDialog, NameField, nameFrom } from "@/components/dialog";
import Canvas, { type CanvasControls } from "@/components/editor/canvas";
import { CropDialog } from "@/components/editor/crop-dialog";
import { ColorField } from "@/components/editor/fields";
import { HappenedDialog, StampedDialog } from "@/components/editor/happened";
import { ImagePanel } from "@/components/editor/image-panel";
import { Inspector } from "@/components/editor/inspector";
import { LineUp } from "@/components/editor/line-up";
import { OlderVersions } from "@/components/editor/older-versions";
import { ShortcutsDialog } from "@/components/editor/shortcuts";
import { fitText, loadFonts } from "@/components/editor/text";
import { useBoard, type Editor } from "@/components/editor/use-board";
import { useClipboard } from "@/components/editor/use-clipboard";
import { WallpaperDialog } from "@/components/editor/wallpaper";
import { Layers } from "@/components/editor/layers";
import { Menu } from "@/components/menu";
import { ShareDialog } from "@/components/share/share-dialog";
import { StickerPicker } from "@/components/stickers/sticker-picker";
import { Parts } from "@/components/parts";
import { lineUp, spaceOut } from "@/lib/arrange";
import { keepOnBoard, offBoard, renameBoard } from "@/lib/boards";
import { canComeTrue } from "@/lib/came-true";
import { applyCut, type CroppedElement } from "@/lib/crop";
import { elementLabel } from "@/lib/element-label";
import { FONTS } from "@/lib/fonts";
import { FRAMES } from "@/lib/frames";
import { countKept } from "@/lib/images/used";
import type { LiveLink } from "@/lib/live";
import { materialParts, MATERIALS, PAPERS, paperParts } from "@/lib/materials";
import { UserError } from "@/lib/names";
import { pictureToPdf } from "@/lib/pdf";
import { isOneOf, useRemembered } from "@/lib/remember";
import { cutOutImage, isCutOut } from "@/lib/remove-background";
import { saveFile } from "@/lib/save-file";
import { SHAPES } from "@/lib/shapes";
import { photoSticker, stickerUrl, type PhotoSticker } from "@/lib/stickers";
import { syncWords, useSync } from "@/lib/sync";
import type { Board, BoardElement, FontName, ImageAsset, Library } from "@/lib/types";
import { saveUpload } from "@/lib/uploads";
import "./editor.css";
import "./extras.css";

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
/** What a room adds to the editor: hearts and notes on items. */
export type RoomParts = {
  /** What sits on the items' corners. */
  marks: (layer: RefObject<Konva.Layer | null>, selected: string[]) => ReactNode;
  /** Buttons for the one item that's selected. */
  buttons: (id: string) => ReactNode;
  onLove: (id: string, x: number, y: number) => void;
  /** Filled in by the editor, so a list elsewhere can select an item and bring it into view. */
  pick: RefObject<(id: string) => void>;
};

/** One of your own boards. */
export default function BoardEditor({ board, library, startWith }: {
  board: Board;
  library: Library;
  /** An item to select on opening, for links from the Yearbook. */
  startWith: string | null;
}) {
  const editor = useBoard(board, library.images), sync = useSync();
  const [renaming, setRenaming] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [versions, setVersions] = useState(false);
  const [wentBack, setWentBack] = useState({ message: "" });
  return (
    <EditorScreen board={board} library={library} editor={editor} startWith={startWith} own news={wentBack}
      status={editor.status === "problem" ? editor.problem : editor.status === "saving" ? "Saving…" : syncWords(sync)}
      start={<>
        <Link href="/boards?all" className="icon-button" aria-label="All boards" title="All boards"><ArrowLeft size={18} aria-hidden /></Link>
        <h1>{board.name}</h1>
        <button type="button" className="icon-button" aria-label="Rename board" title="Rename" onClick={() => setRenaming(true)}><Pencil size={15} aria-hidden /></button>
      </>}
      actions={<>
        <button type="button" className="icon-button share-icon" aria-label="Share by link" title="Share by link" onClick={() => setSharing(true)}><Link2 size={18} aria-hidden /></button>
        <Link href={`/rooms?board=${board.id}`} className="button share-link"><Users size={16} aria-hidden /> Make it with friends</Link>
        <Menu label="More for this board" button={<Ellipsis size={18} aria-hidden />}>
          <button type="button" onClick={() => setSharing(true)}>Share by link</button>
          <button type="button" onClick={() => setVersions(true)}>Older versions</button>
          <button type="button" onClick={() => setRenaming(true)}>Rename board</button>
          <Link href={`/rooms?board=${board.id}`}>Make it with friends</Link>
        </Menu>
      </>}>
      {sharing && <ShareDialog board={{ ...board, elements: editor.elements, background: editor.background }} images={editor.images} onClose={() => setSharing(false)} />}
      {versions && <OlderVersions board={board} editor={editor} onClose={() => setVersions(false)} onBack={(time) => setWentBack({ message: `This is your board from ${time[0].toLowerCase()}${time.slice(1)}. Undo takes you forward again.` })} />}
      {renaming && (
        <FormDialog title="Rename board" submitLabel="Save" onClose={() => setRenaming(false)} change={(l, form) => renameBoard(l, board.id, nameFrom(form))} onDone={() => {}}>
          <NameField defaultValue={board.name} />
        </FormDialog>
      )}
    </EditorScreen>
  );
}

/** The whole editor. Your own boards and a room's live board both use it, and differ only in where the work is kept. */
export function EditorScreen({ board, library, editor, startWith = null, own = false, news, start, status, actions, live, memberIds, room, children }: {
  board: Board;
  library: Library;
  editor: Editor;
  startWith?: string | null;
  /** One of your own boards, where dreams can come true. */
  own?: boolean;
  /** Something to say on the board. A new object says it again. */
  news?: { message: string };
  /** The left end of the top bar: the way back, and the name. */
  start: ReactNode;
  status: ReactNode;
  /** What sits beside Download. */
  actions: ReactNode;
  /** In a room: what friends are doing this moment. */
  live?: LiveLink;
  memberIds?: string[];
  room?: RoomParts;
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
  const [cropping, setCropping] = useState<string | null>(null);
  const [cuttingOut, setCuttingOut] = useState(false);
  const [swapping, setSwapping] = useState<string | null>(null);
  const [dialog, setDialog] = useState<"happened" | "wallpaper" | "shortcuts" | null>(null);
  useEffect(() => {
    if (news?.message) setMessage(news.message);
  }, [news]);
  // Messages go by themselves. Ones that end in dots are still busy.
  useEffect(() => {
    if (!message || message.endsWith("…")) return;
    const timer = setTimeout(() => setMessage(""), 6000);
    return () => clearTimeout(timer);
  }, [message]);

  useEffect(() => {
    void loadFonts().then(() => setReady(true));
  }, []);

  // Undo can remove something that was selected.
  const selected = elements.filter((e) => picked.includes(e.id));
  const ids = selected.map((e) => e.id);
  const movable = selected.filter((e) => !e.locked).map((e) => e.id);
  /** The one selected thing, when it can be changed. */
  const only = selected.length === 1 && !selected[0].locked ? selected[0] : null;

  const pick = (id: string) => { setPicked([id]); canvas.current?.show(id); };
  useEffect(() => { if (room) room.pick.current = pick; });

  const lost = elements.filter((e) => !e.hidden && !e.locked && offBoard(e, board)).map((e) => e.id);

  function openPanel(name: PanelName, button?: HTMLElement) {
    if (button) {
      const stage = button.closest(".editor-stage")!.getBoundingClientRect(), at = button.getBoundingClientRect();
      setPanelAt(Math.round(at.left + at.width / 2 - stage.left));
    }
    setPanel(button && panel === name && !swapping ? null : name);
    setSwapping(null);
    setSideSheet(false);
  }

  /** Adds an item around a point, or round the middle in a widening swirl, so new items don't hide each other. */
  function add(width: number, height: number, make: (placed: Omit<BoardElement, "type">) => BoardElement, at?: Point) {
    const id = crypto.randomUUID();
    edit((c) => {
      const n = c.elements.length, turn = n * 2.4, far = n ? Math.min(board.width, board.height) * (0.1 + 0.055 * (n % 5)) : 0;
      const centre = at ?? { x: board.width / 2 + Math.cos(turn) * far * 1.25, y: board.height / 2 + Math.sin(turn) * far };
      const element = keepOnBoard(fitText(make({
        id, x: Math.round(centre.x - width / 2), y: Math.round(centre.y - height / 2), width, height,
        rotation: 0, opacity: 1, locked: false, hidden: false,
      })), board);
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

  /** The photo waiting for another to take its place. Choosing something else lets it go. */
  const swapped = panel === "images" && only?.type === "image" && only.id === swapping ? only : null;
  useEffect(() => {
    if (swapping && !swapped) setSwapping(null);
  }, [swapping, swapped]);
  function startSwap(id: string) {
    openPanel("images");
    setSwapping(id);
  }
  function swapPhoto(id: string, image: ImageAsset) {
    editor.addImage(image);
    countKept([image]);
    // The crop belonged to the old photo.
    editElements([id], (e) => (e.type === "image" ? { ...e, imageId: image.id, crop: undefined, cut: undefined } : e));
    setMessage("Swapped. Undo brings the old one back.");
    if (!isWide()) setPanel(null);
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
    const copies = selected.map((e) => keepOnBoard({ ...e, id: crypto.randomUUID(), x: e.x + offset, y: e.y + offset, locked: false }, board));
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
  /** The one selected picture that can be cropped: a photo, or a sticker that is one. */
  const picture: CroppedElement | null = only?.type === "image" || (only?.type === "sticker" && photoSticker(only.sticker)) ? only : null;
  const cropped = elements.find((e): e is CroppedElement => e.id === cropping && (e.type === "image" || e.type === "sticker"));
  const canCutOut = picture?.type === "image" && images[picture.imageId] && !isCutOut(images[picture.imageId]);

  async function cutOut() {
    if (picture?.type !== "image" || cuttingOut) return;
    const { id, imageId } = picture;
    setCuttingOut(true);
    try {
      const image = await cutOutImage(images[imageId], setMessage);
      editor.addImage(image);
      // It may have been changed or removed while we worked.
      editElements([id], (e) => (e.type === "image" && e.imageId === imageId ? { ...e, imageId: image.id } : e));
      setMessage("Background gone. Undo brings it back.");
    } catch (error) {
      setMessage(error instanceof UserError ? error.message : "That photo couldn’t be cut out.");
    }
    setCuttingOut(false);
  }

  /** What the "It happened!" button is about: one photo, text, note or sticker on your own board. */
  const dream = own && selected.length === 1 && canComeTrue(selected[0]) ? selected[0] : null;
  const shown = selected.filter((e) => !e.hidden);
  const canLineUp = shown.length > 1 && shown.some((e) => !e.locked);
  const lineUpButtons = (
    <LineUp count={shown.length} onLineUp={(side) => edit((c) => ({ ...c, elements: lineUp(c.elements, ids, side, board) }))}
      onSpaceOut={(direction) => edit((c) => ({ ...c, elements: spaceOut(c.elements, ids, direction, board) }))} />
  );
  useClipboard({
    board, editor, selected, onRemove: remove, onPick: (chosen) => { setPicked(chosen); setHand(false); }, onFiles: (files) => void dropFiles(files), say: setMessage,
    onWords: (text) => addText(text, "sans", unit * (text.length < 60 ? 0.05 : text.length < 240 ? 0.032 : 0.024)),
  });

  const reorder = (id: string, by: 1 | -1) => moveTo(id, elements.findIndex((e) => e.id === id) + by);

  async function download(kind: "PNG" | "PDF") {
    const failed = "The picture couldn’t be made. Wait for the images to load, then try again.";
    let blob = await canvas.current?.picture(kind === "PDF" ? "image/jpeg" : "image/png").catch(() => null);
    if (blob && kind === "PDF") blob = pictureToPdf(new Uint8Array(await blob.arrayBuffer()), board.width, board.height);
    if (!blob) return setMessage(failed);
    saveFile(blob, board.name, kind.toLowerCase());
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
    else if (key === "?") setDialog("shortcuts");
    // A menu closes itself first, and what's selected stays.
    else if (key === "escape" && target.closest(".menu")) return;
    else if (key === "escape") panel ? setPanel(null) : setPicked([]);
    else if (key === "]" && ids.length === 1) reorder(ids[0], 1);
    else if (key === "[" && ids.length === 1) reorder(ids[0], -1);
    else if (arrows[key] && movable.length) {
      const [dx, dy] = arrows[key], far = event.shiftKey ? 10 : 1;
      editElements(movable, (e) => keepOnBoard({ ...e, x: e.x + dx * far, y: e.y + dy * far }, board), burst("nudge"));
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
          <button type="button" className="icon-button help-button" aria-label="Keyboard shortcuts" title="Keyboard shortcuts (?)" onClick={() => setDialog("shortcuts")}><CircleHelp size={18} aria-hidden /></button>
          {actions}
          <Menu label="Download" className="download-menu" button={<><Download size={16} aria-hidden /> Download</>}>
            <button type="button" onClick={() => void download("PNG")}>Picture (PNG)</button>
            <button type="button" onClick={() => void download("PDF")}>Document (PDF)</button>
            <button type="button" onClick={() => setDialog("wallpaper")}>Phone wallpaper</button>
          </Menu>
        </span>
      </div>

      <div className="editor-stage">
        {ready && (
          <Canvas ref={canvas} board={board} elements={elements} background={background} images={images} selected={ids} onSelect={setPicked}
            editElements={editElements} lockRatio={lockRatio} hand={hand} snap={snap === "on"} grid={grid === "on"} covered={panel === "images" ? 304 : 0} live={live} memberIds={memberIds}
            marks={room && ((layer) => room.marks(layer, ids))} onLove={room?.onLove}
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
            {ids.length === 1 && room?.buttons(ids[0])}
            <button type="button" className="icon-button" aria-label="Edit this item" title="Edit" onClick={() => { setPanel(null); setSideSheet(true); setSide("on"); }}><SlidersHorizontal size={18} aria-hidden /></button>
            {only?.type === "image" && <button type="button" className="icon-button" aria-label="Swap photo" title="Swap photo" aria-pressed={!!swapped} onClick={() => startSwap(only.id)}><RefreshCw size={18} aria-hidden /></button>}
            {picture && <button type="button" className="icon-button" aria-label="Crop" title="Crop" onClick={() => setCropping(picture.id)}><Crop size={18} aria-hidden /></button>}
            {canCutOut && <button type="button" className="icon-button roomy" aria-label="Remove background" title="Remove background" disabled={cuttingOut} onClick={() => void cutOut()}><Eraser size={18} aria-hidden /></button>}
            <button type="button" className="icon-button" aria-label="Make a copy" title="Copy" onClick={duplicate}><Copy size={18} aria-hidden /></button>
            {canLineUp && <Menu label="Line up and space out" className="line-up-menu" button={<AlignStartVertical size={18} aria-hidden />}>{lineUpButtons}</Menu>}
            {ids.length === 1 && <button type="button" className="icon-button roomy" aria-label="Bring forward" title="Bring forward" onClick={() => reorder(ids[0], 1)}><ArrowUp size={18} aria-hidden /></button>}
            {ids.length === 1 && <button type="button" className="icon-button roomy" aria-label="Send back" title="Send back" onClick={() => reorder(ids[0], -1)}><ArrowDown size={18} aria-hidden /></button>}
            <button type="button" className="icon-button" aria-label="Remove" title="Remove" disabled={!movable.length} onClick={remove}><Trash2 size={18} aria-hidden /></button>
            {ids.length === 1 && (
              <Menu label="More for this item" className="cosy" button={<Ellipsis size={18} aria-hidden />}>
                <button type="button" onClick={() => reorder(ids[0], 1)}>Bring forward</button>
                <button type="button" onClick={() => reorder(ids[0], -1)}>Send back</button>
                {canCutOut && <button type="button" disabled={cuttingOut} onClick={() => void cutOut()}>Remove background</button>}
              </Menu>
            )}
            {dream && <button type="button" className="happened-button" aria-label={dream.cameTrue ? "This one came true" : "It happened!"} title={dream.cameTrue ? "This one came true" : "It happened!"} aria-pressed={!!dream.cameTrue} onClick={() => setDialog("happened")}>
              {dream.cameTrue ? <Heart size={16} fill="currentColor" aria-hidden /> : <PartyPopper size={17} aria-hidden />}<span>{dream.cameTrue ? "Came true" : "It happened!"}</span>
            </button>}
          </div>
        )}
        {lost.length > 0 && (
          <p className="stage-lost">{lost.length === 1 ? "One thing is" : `${lost.length} things are`} off the board.
            <button type="button" onClick={() => { editElements(lost, (e) => keepOnBoard(e, board)); setPicked(lost); }}>Bring {lost.length === 1 ? "it" : "them"} back</button></p>
        )}
        <p role="status" className="stage-message">{message}</p>
        <section className="editor-panel" data-panel={panel ?? undefined} hidden={!panel} aria-label={swapped ? "Swap photo" : PANELS.find(([id]) => id === panel)?.[1]} style={{ "--at": `${panelAt}px` } as CSSProperties}>
          <div className="panel-top"><h2>{swapped ? "Swap photo" : PANELS.find(([id]) => id === panel)?.[1]}</h2><button type="button" className="icon-button" aria-label="Close panel" onClick={() => { setPanel(null); setSwapping(null); }}><X size={18} aria-hidden /></button></div>
          {/* Kept in place so a search isn't lost when looking at another panel. */}
          <div hidden={panel !== "images"}>
            {swapped && <p className="swap-words">Choose the photo to go in its place. Its size, frame and tilt stay the same.</p>}
            <ImagePanel swapping={!!swapped} library={library} workspaceId={board.workspaceId} source={source} onSource={setSource} found={found} onFound={setFound} onAdd={(image) => (swapped ? swapPhoto(swapped.id, image) : addImage(image))} />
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
            {canLineUp && lineUpButtons}
            {dream && (
              <button type="button" className="happened-button" aria-pressed={!!dream.cameTrue} onClick={() => setDialog("happened")}>
                {dream.cameTrue ? <Heart size={16} fill="currentColor" aria-hidden /> : <PartyPopper size={17} aria-hidden />}<span>{dream.cameTrue ? "This one came true" : "It happened!"}</span>
              </button>
            )}
            {room && ids.length === 1 && <div className="room-buttons">{room.buttons(ids[0])}</div>}
            {picture && (
              <div className="button-row side-actions">
                {picture.type === "image" && <button type="button" aria-pressed={!!swapped} onClick={() => startSwap(picture.id)}><RefreshCw size={16} aria-hidden /> Swap photo</button>}
                <button type="button" onClick={() => setCropping(picture.id)}><Crop size={16} aria-hidden /> Crop</button>
                {canCutOut && <button type="button" disabled={cuttingOut} onClick={() => void cutOut()}><Eraser size={16} aria-hidden /> {cuttingOut ? "Cutting out…" : "Remove background"}</button>}
              </div>
            )}
            <Inspector selected={selected} lockRatio={lockRatio} onLockRatio={setLockRatio} change={(change, step) => editElements(ids, (e) => keepOnBoard(fitText(change(e)), board), step ? burst(step) : null)} />
          </section>
        )}
        <Layers elements={elements} images={images} selected={ids} onSelect={setPicked} onMove={moveTo} onChange={(id, change) => editElements([id], change)} />
      </aside>

      {cropped && (
        <CropDialog key={cropped.id} element={cropped} title={elementLabel(cropped, images)} onClose={() => setCropping(null)}
          url={cropped.type === "image" ? images[cropped.imageId]?.fullUrl ?? "" : stickerUrl(cropped.sticker)}
          onApply={(photo, cut) => editElements([cropped.id], (e) => (e.type === "image" || e.type === "sticker" ? keepOnBoard(applyCut(e, photo, cut), board) : e))} />
      )}
      {dialog === "happened" && dream && !dream.cameTrue && (
        <HappenedDialog element={dream} boardId={board.id} library={library} images={images} onClose={() => setDialog(null)} onStamp={(date, remembered) => {
          editElements([dream.id], (e) => ({ ...e, cameTrue: date }));
          setMessage(remembered ? `Dream come true. It’s in your ${date.slice(0, 4)} Yearbook too.` : "Dream come true. It has its stamp now.");
          // Once the window has closed, so it falls over the board.
          setTimeout(() => confetti(), 80);
        }} />
      )}
      {dialog === "happened" && dream?.cameTrue && (
        <StampedDialog element={dream} boardId={board.id} library={library} onClose={() => setDialog(null)} onRemove={() => {
          editElements([dream.id], ({ cameTrue: _, ...e }) => e as BoardElement);
          setMessage("The stamp is off.");
        }} />
      )}
      {dialog === "wallpaper" && <WallpaperDialog board={board} background={background.color} onClose={() => setDialog(null)} onDone={() => setMessage("Downloaded. Set it as your wallpaper in your phone’s settings.")}
        picture={(scale) => canvas.current?.picture("image/png", scale).catch(() => null) ?? Promise.resolve(null)} />}
      {dialog === "shortcuts" && <ShortcutsDialog onClose={() => setDialog(null)} />}
      {children}
    </div>
  );
}

/** Quick repeats of the same change share a name, so they undo together. */
const burst = (name: string) => `${name}-${Math.floor(Date.now() / 1500)}`;
