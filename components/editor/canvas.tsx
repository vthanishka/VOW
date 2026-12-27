"use client";

import Konva from "konva";
import {
  useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type DragEvent, type ReactNode, type Ref, type RefObject, type TouchEvent,
} from "react";
import { flushSync } from "react-dom";
import { Ellipse, Group, Image as KonvaImage, Layer, Line, Path, Rect, Shape, Stage, Text, Transformer } from "react-konva";
import { LINE_HEIGHT, NOTE_INK, NOTE_PADDING, NOTE_SIZE } from "@/components/board-preview";
import { dragged, IMAGE_DRAG_TYPE } from "@/components/editor/drag";
import { FriendPointers, useFriendsMotion } from "@/components/editor/friends";
import { fitText, fontFamily, fontStyle } from "@/components/editor/text";
import { keepOnBoard } from "@/lib/boards";
import { STAMP, stampSpot } from "@/lib/came-true";
import { cutPart, shownPart } from "@/lib/crop";
import { cutOutline, fitBox, photoBox } from "@/lib/frames";
import type { LiveLink, Spot } from "@/lib/live";
import { materialParts, paperParts, type Part } from "@/lib/materials";
import { shapePath } from "@/lib/shapes";
import { photoSticker, stickerPath, stickerUrl } from "@/lib/stickers";
import type { BoardBackground, BoardElement, Cut, ImageAsset } from "@/lib/types";
import { useImageUrl } from "@/lib/uploads";

export type CanvasControls = {
  zoomBy(factor: number): void;
  fit(): void;
  /** A picture of just the board, at its full size unless told otherwise. */
  picture(type?: "image/png" | "image/jpeg", scale?: number): Promise<Blob | null>;
  /** Moves the view, if it has to, so an item can be seen. */
  show(id: string): void;
};

type Point = { x: number; y: number };
const MIN_SIDE = 12;
const SNAP = 7;

function useLoadedImage(address: string) {
  const url = useImageUrl(address);
  const [state, setState] = useState<{ url: string; image: HTMLImageElement | null }>();
  useEffect(() => {
    if (!url) return;
    const image = new window.Image();
    // Without this, the browser won't let the board be exported.
    image.crossOrigin = "anonymous";
    image.onload = () => setState({ url, image });
    image.onerror = () => setState({ url, image: null });
    image.src = url;
    return () => {
      image.onload = image.onerror = null;
    };
  }, [url]);
  const done = state?.url === url ? state : undefined;
  return { image: done?.image ?? null, missing: url === null || done?.image === null };
}

/** Tape, paper and patterns. The browser draws these paths much faster than one shape per mark. */
function PartsShape({ parts }: { parts: Part[] }) {
  const paths = useMemo(() => parts.map((part) => ({ ...part, path: new Path2D(part.d) })), [parts]);
  return (
    <Shape listening={false} sceneFunc={(context) => {
      const c = context._context;
      for (const p of paths) {
        c.save();
        c.globalAlpha *= p.opacity ?? 1;
        if (p.fill) { c.fillStyle = p.fill; c.fill(p.path); }
        if (p.stroke) { c.strokeStyle = p.stroke; c.lineWidth = p.strokeWidth ?? 1; c.stroke(p.path); }
        c.restore();
      }
    }} />
  );
}

function Photo({ asset, element: e }: { asset: ImageAsset | undefined; element: Extract<BoardElement, { type: "image" }> }) {
  const { image, missing } = useLoadedImage(asset?.fullUrl ?? "");
  const { width, height } = e;
  const box = photoBox(e.frame, width, height);
  const cut = cutOutline(e.frame, width, height);
  const paper = e.frame === "print" || e.frame === "polaroid";
  const line = Math.max(2, Math.min(width, height) * 0.008);
  const natural = image && { width: image.naturalWidth, height: image.naturalHeight };
  return (
    <>
      <Rect width={width} height={height} fill={paper ? "#fffdfa" : undefined}
        {...(paper && { shadowColor: "#493024", shadowOpacity: 0.28, shadowBlur: 16, shadowOffsetY: 6 })} />
      <Group clipFunc={cut ? () => { const path = new Path2D(cut); return [path]; } : undefined}>
        {!natural && <Rect {...box} fill={asset?.color ?? "#d3e2fc"} />}
        {missing && <Text text="This image couldn’t load" {...box} align="center" verticalAlign="middle" fontSize={20} fill={NOTE_INK} />}
        {natural && (e.fit === "fit"
          ? <KonvaImage image={image} {...fitBox(cutPart(natural, e.cut), box)} crop={cutPart(natural, e.cut)} />
          : <KonvaImage image={image} {...box} crop={shownPart(natural, box, e)} />)}
      </Group>
      {e.frame === "thin" && <Rect x={line / 2} y={line / 2} width={width - line} height={height - line} stroke="#493024" strokeWidth={line} />}
    </>
  );
}

/** A shape stretched to its box. The border is drawn afterwards, so it stays even. */
function PathShape({ d, width, height, fill, border }: { d: string; width: number; height: number; fill: string; border?: { color: string; width: number } }) {
  const path = useMemo(() => {
    const stretched = new Path2D();
    stretched.addPath(new Path2D(d), new DOMMatrix().scale(width / 100, height / 100));
    return stretched;
  }, [d, width, height]);
  return (
    <>
      <Rect width={width} height={height} fill="transparent" />
      <Shape listening={false} sceneFunc={(context) => {
        const c = context._context;
        c.fillStyle = fill;
        c.fill(path);
        if (border?.width) { c.strokeStyle = border.color; c.lineWidth = border.width; c.lineJoin = "round"; c.stroke(path); }
      }} />
    </>
  );
}

function StickerPhoto({ url, width, height, cut }: { url: string; width: number; height: number; cut?: Cut }) {
  const { image } = useLoadedImage(url);
  return <><Rect width={width} height={height} fill="transparent" />{image && <KonvaImage image={image} width={width} height={height} crop={cut && cutPart({ width: image.naturalWidth, height: image.naturalHeight }, cut)} />}</>;
}

function Material({ element: e }: { element: Extract<BoardElement, { type: "material" }> }) {
  const parts = useMemo(() => materialParts(e.material, e.width, e.height, e.color), [e.material, e.width, e.height, e.color]);
  return <><Rect width={e.width} height={e.height} fill="transparent" /><PartsShape parts={parts} /></>;
}

function Note({ element: e, editing }: { element: Extract<BoardElement, { type: "note" }>; editing: boolean }) {
  const parts = useMemo(() => paperParts(e.paper ?? "plain", e.width, e.height, 26), [e.paper, e.width, e.height]);
  return (
    <>
      <Rect width={e.width} height={e.height} fill={e.color} shadowColor="#493024" shadowOpacity={0.22} shadowBlur={18} shadowOffsetY={8} />
      <PartsShape parts={parts} />
      <Text visible={!editing} text={e.text} width={e.width} height={e.height} padding={NOTE_PADDING} fontSize={NOTE_SIZE}
        lineHeight={LINE_HEIGHT} fontFamily={fontFamily(e.font ?? "sans")} fill={NOTE_INK} />
    </>
  );
}

function Content({ element: e, images, editing }: { element: BoardElement; images: Record<string, ImageAsset>; editing: boolean }) {
  const { width, height } = e;
  switch (e.type) {
    case "image": return <Photo asset={images[e.imageId]} element={e} />;
    case "material": return <Material element={e} />;
    case "note": return <Note element={e} editing={editing} />;
    case "shape": {
      const line = e.border?.width ? { stroke: e.border.color, strokeWidth: e.border.width } : {};
      const inset = (e.border?.width ?? 0) / 2;
      const path = shapePath(e.shape);
      if (path) return <PathShape d={path} width={width} height={height} fill={e.color} border={e.border} />;
      return e.shape === "ellipse"
        ? <Ellipse x={width / 2} y={height / 2} radiusX={Math.max(0, width / 2 - inset)} radiusY={Math.max(0, height / 2 - inset)} fill={e.color} {...line} />
        : <Rect x={inset} y={inset} width={Math.max(0, width - inset * 2)} height={Math.max(0, height - inset * 2)} cornerRadius={Math.min(e.radius ?? 0, width / 2, height / 2)} fill={e.color} {...line} />;
    }
    case "sticker":
      if (photoSticker(e.sticker)) return <StickerPhoto url={stickerUrl(e.sticker)} width={width} height={height} cut={e.cut} />;
      return (
        <>
          <Rect width={width} height={height} />
          <Path data={stickerPath(e.sticker)} scaleX={width / 100} scaleY={height / 100} fill={e.color} />
        </>
      );
    case "text":
      return (
        <>
          <Rect width={width} height={height} fill="transparent" />
          <Text visible={!editing} text={e.text} width={width} fontSize={e.fontSize} lineHeight={e.lineHeight ?? LINE_HEIGHT} align={e.align}
            fontFamily={fontFamily(e.font)} fontStyle={fontStyle(e)} fill={e.color} />
        </>
      );
  }
}

/** New items settle into place. Only the drawing moves, never the saved position. */
function Settle({ active, width, height, onMove, children }: {
  active: boolean; width: number; height: number; onMove: () => void; children: ReactNode;
}) {
  const ref = useRef<Konva.Group>(null);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node || !active || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    node.scale({ x: 0.86, y: 0.86 });
    node.opacity(0);
    const tween = new Konva.Tween({ node, scaleX: 1, scaleY: 1, opacity: 1, duration: 0.32, easing: Konva.Easings.BackEaseOut, onUpdate: onMove, onFinish: onMove });
    tween.play();
    return () => {
      tween.destroy();
      node.scale({ x: 1, y: 1 });
      node.opacity(1);
    };
    // Only when the item first appears.
  }, []);
  return <Group ref={ref} x={width / 2} y={height / 2} offsetX={width / 2} offsetY={height / 2}>{children}</Group>;
}

/** "It happened". It sits above everything, goes wherever its item goes, and lands with a thump when it's new. */
function Stamp({ element: e, board, lands }: { element: BoardElement; board: { width: number; height: number }; lands: boolean }) {
  const ref = useRef<Konva.Group>(null), mark = useRef<Konva.Group>(null);
  const { x, y, size, rotation } = stampSpot(e, board), scale = size / 100;
  useEffect(() => {
    const item = ref.current?.getLayer()?.findOne(`#${e.id}`);
    // While it's being dragged or turned, only the canvas knows where it is.
    item?.on("xChange.stamp yChange.stamp rotationChange.stamp", () => ref.current?.setAttrs({ x: item.x(), y: item.y(), rotation: item.rotation() }));
    return () => void item?.off(".stamp");
  }, [e.id]);
  useLayoutEffect(() => {
    const node = mark.current;
    if (!node || !lands || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    node.scale({ x: scale * 2.6, y: scale * 2.6 });
    node.opacity(0);
    const tween = new Konva.Tween({ node, scaleX: scale, scaleY: scale, opacity: 1, duration: 0.42, easing: Konva.Easings.BackEaseOut });
    tween.play();
    return () => {
      tween.destroy();
      node.scale({ x: scale, y: scale });
      node.opacity(1);
    };
    // Only when the stamp first appears.
  }, []);
  return (
    <Group ref={ref} x={e.x + e.width / 2} y={e.y + e.height / 2} offsetX={e.width / 2} offsetY={e.height / 2} rotation={e.rotation} listening={false}>
      <Group ref={mark} x={x} y={y} offsetX={50} offsetY={50} scaleX={scale} scaleY={scale} rotation={rotation}><PartsShape parts={STAMP} /></Group>
    </Group>
  );
}

/** The green cutting mat under the board, with its grid and rulers. The same green fills the rest of the screen. Never part of the exported picture. */
function CuttingMat({ width, height }: { width: number; height: number }) {
  const small = Math.max(20, Math.round(Math.min(width, height) / 40 / 10) * 10), big = small * 5;
  const edge = big * 1.5;
  // The mat's lines start at the board's corner, so the numbers measure the board.
  const across = Math.ceil(width / big + 0.6), down = Math.ceil(height / big + 0.6);
  const left = -big, top = -big, right = across * big, bottom = down * big;
  const lines = (step: number) => {
    let d = "";
    for (let x = left; x <= right; x += step) d += `M${x} ${top}V${bottom}`;
    for (let y = top; y <= bottom; y += step) d += `M${left} ${y}H${right}`;
    return d;
  };
  const parts = useMemo((): Part[] => [
    { d: lines(small), stroke: "#dbe8d6", strokeWidth: small / 26, opacity: 0.1 },
    { d: lines(big), stroke: "#e6efdf", strokeWidth: small / 14, opacity: 0.26 },
  ], [width, height]);
  const numbers = { fontSize: small * 0.62, fill: "#e6efdf", opacity: 0.55, fontFamily: fontFamily("sans"), listening: false } as const;
  return (
    <>
      <Rect x={left - edge * 0.45} y={top - edge * 0.45} width={right - left + edge * 0.9} height={bottom - top + edge * 0.9} cornerRadius={small}
        fill="#4f7a63" />
      <PartsShape parts={parts} />
      {Array.from({ length: across + 2 }, (_, i) => <Text key={`x${i}`} text={String(i * 5 - 5)} x={left + i * big - big / 2} y={bottom + small * 0.25} width={big} align="center" {...numbers} />)}
      {Array.from({ length: down + 2 }, (_, i) => <Text key={`y${i}`} text={String(i * 5 - 5)} x={left - small * 1.4} y={top + i * big - small * 0.3} width={small * 1.2} align="right" {...numbers} />)}
    </>
  );
}

/** The room the toolbar takes at the bottom. */
const TOOLBAR = 92;

const NO_ONE: string[] = [];

export default function Canvas({
  ref, board, elements, background, images, selected, onSelect, editElements, onDropImage, onDropFiles, lockRatio, hand, snap, grid, covered, live, memberIds = NO_ONE, marks, onLove, children,
}: {
  ref: Ref<CanvasControls>;
  board: { width: number; height: number; name: string };
  elements: BoardElement[];
  background: BoardBackground;
  images: Record<string, ImageAsset>;
  selected: string[];
  onSelect: (ids: string[]) => void;
  editElements: (ids: string[], change: (e: BoardElement) => BoardElement, step?: string | null) => void;
  onDropImage: (id: string, at: Point) => void;
  onDropFiles: (files: File[], at: Point) => void;
  lockRatio: boolean;
  /** Dragging moves the view instead of the items. */
  hand: boolean;
  snap: boolean;
  grid: boolean;
  /** How much of the left side a panel covers. */
  covered: number;
  /** In a room: friends' pointers and what they're dragging. */
  live?: LiveLink;
  memberIds?: string[];
  /** In a room: what sits on the items' corners. Drawn over the board, so it's never in the picture. */
  marks?: (layer: RefObject<Konva.Layer | null>) => ReactNode;
  /** In a room: something without words was double-clicked. */
  onLove?: (id: string, x: number, y: number) => void;
  /** Words shown in the middle of the paper. Inside the canvas, so photos can be dropped on them. */
  children?: ReactNode;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<Konva.Layer>(null);
  const handlesRef = useRef<Konva.Transformer>(null);
  const [box, setBox] = useState({ width: 0, height: 0 });
  const [view, setView] = useState({ x: 0, y: 0, scale: 1 });
  const touched = useRef(false);
  const gesture = useRef(0);
  const pinch = useRef<{ distance: number; at: Point } | null>(null);
  const firstIds = useRef(new Set(elements.map((e) => e.id)));
  const firstStamps = useRef(new Set(elements.filter((e) => e.cameTrue).map((e) => e.id)));
  const [editing, setEditing] = useState<string | null>(null);
  const [ghost, setGhost] = useState<Point | null>(null);
  const [guides, setGuides] = useState<{ x: number | null; y: number | null }>({ x: null, y: null });
  const [space, setSpace] = useState(false);
  const panning = hand || space;

  const fitIn = useCallback((width: number, height: number) => {
    // Fit the part that the open panel and the toolbar leave free.
    const left = width > 700 ? covered : 0, free = { width: width - left, height: height - TOOLBAR };
    const margin = Math.min(80, free.width * 0.12);
    const scale = Math.max(0.05, Math.min((free.width - margin) / board.width, (free.height - margin * 0.7) / board.height));
    setView({ scale, x: left + (free.width - board.width * scale) / 2, y: (free.height - board.height * scale) / 2 });
  }, [board.width, board.height, covered]);

  useLayoutEffect(() => {
    const element = boxRef.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setBox({ width, height });
      // Keep the board in view until the person chooses their own view.
      if (!touched.current) fitIn(width, height);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [fitIn]);

  // Holding the space bar turns the pointer into a hand.
  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.code !== "Space" || (event.target as HTMLElement).closest("input, textarea, select, button, a, summary, dialog")) return;
      event.preventDefault();
      setSpace(true);
    };
    const up = (event: KeyboardEvent) => event.code === "Space" && setSpace(false);
    const leave = () => setSpace(false);
    addEventListener("keydown", down);
    addEventListener("keyup", up);
    addEventListener("blur", leave);
    return () => {
      removeEventListener("keydown", down);
      removeEventListener("keyup", up);
      removeEventListener("blur", leave);
    };
  }, []);

  const zoomAt = useCallback((factor: number, at: Point, move: Point = { x: 0, y: 0 }) => {
    touched.current = true;
    setView((v) => {
      const scale = Math.max(0.05, Math.min(6, v.scale * factor));
      const by = scale / v.scale;
      return { scale, x: at.x - (at.x - v.x) * by + move.x, y: at.y - (at.y - v.y) * by + move.y };
    });
  }, []);

  /** Two fingers zoom and move the view. */
  function onTouchMove(event: TouchEvent) {
    if (event.touches.length !== 2) return;
    const rect = boxRef.current!.getBoundingClientRect();
    const [a, b] = Array.from(event.touches).map((t) => ({ x: t.clientX - rect.left, y: t.clientY - rect.top }));
    const now = { distance: Math.hypot(a.x - b.x, a.y - b.y), at: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
    const before = pinch.current;
    pinch.current = now;
    if (before && before.distance > 0) zoomAt(now.distance / before.distance, now.at, { x: now.at.x - before.at.x, y: now.at.y - before.at.y });
  }

  useImperativeHandle(ref, () => ({
    zoomBy: (factor) => zoomAt(factor, { x: box.width / 2, y: box.height / 2 }),
    fit: () => {
      touched.current = false;
      fitIn(box.width, box.height);
    },
    show(id) {
      const e = elements.find((item) => item.id === id);
      if (!e) return;
      // On wide screens a card covers the right side.
      const free = { width: box.width - (box.width > 700 ? 372 : 0), height: box.height - TOOLBAR }, edge = 50;
      setView((v) => {
        const x = v.x + (e.x + e.width / 2) * v.scale, y = v.y + (e.y + e.height / 2) * v.scale;
        if (x > edge && x < free.width - edge && y > edge && y < free.height - edge) return v;
        touched.current = true;
        return { ...v, x: v.x + free.width / 2 - x, y: v.y + free.height / 2 - y };
      });
    },
    async picture(type = "image/png", scale = 1) {
      const layer = layerRef.current;
      const stage = layer?.getStage();
      if (!layer || !stage) return null;
      // Draw at actual size, then put the view back before the browser repaints.
      const before = { x: stage.x(), y: stage.y(), scaleX: stage.scaleX(), scaleY: stage.scaleY() };
      stage.setAttrs({ x: 0, y: 0, scaleX: 1, scaleY: 1 });
      let canvas: HTMLCanvasElement;
      try {
        canvas = layer.toCanvas({ x: 0, y: 0, width: board.width, height: board.height, pixelRatio: scale });
      } finally {
        stage.setAttrs(before);
      }
      return new Promise((resolve) => canvas.toBlob(resolve, type, 0.92));
    },
  }), [box, view, elements, board.width, board.height, fitIn, zoomAt]);

  // Show handles on whatever is selected and movable.
  const usable = elements.filter((e) => selected.includes(e.id) && !e.locked && !e.hidden && e.id !== editing);
  const usableKey = usable.map((e) => e.id).join();
  useLayoutEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    const nodes = usableKey ? usableKey.split(",").map((id) => layer.findOne(`#${id}`)).filter((n) => n !== undefined) : [];
    handlesRef.current?.nodes(nodes);
  }, [usableKey]);
  const refreshHandles = useCallback(() => handlesRef.current?.forceUpdate(), []);
  // The handles don't notice when an item is changed from the side panel.
  useLayoutEffect(refreshHandles, [elements, refreshHandles]);
  /** What your own hand is on. Nothing from outside may move it. */
  const busy = useRef(new Set<string>());
  const held = useRef(new Map<string, Spot>());
  /** While dragging, an item is drawn from where it was picked up, so news from friends can't pull it out of your hand. */
  const pickedUp = useRef(new Map<string, { x: number; y: number }>());
  const settled = useFriendsMotion(layerRef, elements, live, busy, refreshHandles);
  const onlyText = usable.length === 1 && usable[0].type === "text";

  function resized(element: BoardElement, node: Konva.Node) {
    const sx = Math.abs(node.scaleX()), sy = Math.abs(node.scaleY());
    const anchor = handlesRef.current?.getActiveAnchor() ?? "";
    node.scale({ x: 1, y: 1 });
    const width = Math.max(MIN_SIDE, element.width * sx), height = Math.max(MIN_SIDE, element.height * sy);
    busy.current.add(element.id);
    let next: BoardElement = { ...element, width, height, rotation: Math.round(node.rotation() * 10) / 10 };
    if (next.type === "text") {
      // Side handles re-wrap the words. Corner handles make them bigger or smaller.
      if (!anchor.startsWith("middle")) next = { ...next, fontSize: Math.max(6, next.fontSize * sy) };
      next = fitText(next);
    }
    // Text that gains or loses a line should grow downwards, not from the middle.
    const grown = (next.height - height) / 2, turn = (node.rotation() * Math.PI) / 180;
    const at = {
      x: node.x() - Math.sin(turn) * grown - next.width / 2,
      y: node.y() + Math.cos(turn) * grown - next.height / 2,
    };
    // The canvas must be redrawn before the next mouse movement, or the item flickers.
    const done = keepOnBoard({ ...next, ...at }, board);
    settled(element.id, done);
    flushSync(() => editElements([element.id], () => done, `resize-${gesture.current}`));
    if (live) { held.current.set(element.id, done); live.move(held.current); }
  }

  /** Lines an item up with the board and with other items when it comes close. */
  function moved(element: BoardElement, node: Konva.Node, alone: boolean, free: boolean) {
    const next: { x: number | null; y: number | null } = { x: null, y: null };
    if (alone && snap && !free) {
      const reach = SNAP / view.scale;
      const others = elements.filter((e) => e.id !== element.id && !e.hidden && e.rotation % 180 === 0);
      const upright = element.rotation % 180 === 0;
      for (const axis of ["x", "y"] as const) {
        const side = axis === "x" ? "width" : "height";
        const targets = [0, board[side] / 2, board[side], ...others.flatMap((e) => [e[axis], e[axis] + e[side] / 2, e[axis] + e[side]])];
        const half = element[side] / 2, centre = node[axis]();
        let best = reach;
        for (const edge of upright ? [0, -half, half] : [0]) {
          for (const target of targets) {
            const off = target - (centre + edge);
            if (Math.abs(off) >= best) continue;
            best = Math.abs(off);
            node[axis](centre + off);
            next[axis] = target;
          }
        }
      }
    }
    if (next.x !== guides.x || next.y !== guides.y) setGuides(next);
    // The middle never leaves the board, so nothing can be dragged out of sight.
    if (alone) node.position({ x: Math.max(0, Math.min(board.width, node.x())), y: Math.max(0, Math.min(board.height, node.y())) });
    if (live) {
      held.current.set(element.id, { x: node.x() - element.width / 2, y: node.y() - element.height / 2, width: element.width, height: element.height, rotation: element.rotation });
      live.move(held.current);
    }
  }

  const pointOf = (event: DragEvent) => {
    const rect = boxRef.current!.getBoundingClientRect();
    return { x: (event.clientX - rect.left - view.x) / view.scale, y: (event.clientY - rect.top - view.y) / view.scale };
  };
  function drop(event: DragEvent) {
    event.preventDefault();
    setGhost(null);
    const id = event.dataTransfer.getData(IMAGE_DRAG_TYPE), at = pointOf(event);
    if (id) onDropImage(id, at);
    else if (event.dataTransfer.files.length) onDropFiles([...event.dataTransfer.files], at);
  }

  const written = elements.find((e) => e.id === editing);
  const paper = useMemo(() => paperParts(background.pattern, board.width, board.height), [background.pattern, board.width, board.height]);
  const gridLines = useMemo(() => paperParts("grid", board.width, board.height, Math.max(20, Math.round(Math.min(board.width, board.height) / 200) * 10)), [board.width, board.height]);
  const ghostImage = ghost && dragged.image;
  const ghostScale = ghostImage ? Math.min((board.width * 0.42) / ghostImage.width, (board.height * 0.42) / ghostImage.height) * view.scale : 0;

  return (
    <div ref={boxRef} className="canvas" data-dropping={ghost ? true : undefined} data-panning={panning || undefined}
      onPointerMove={live && ((e) => {
        const rect = boxRef.current!.getBoundingClientRect();
        live.point({ x: (e.clientX - rect.left - view.x) / view.scale, y: (e.clientY - rect.top - view.y) / view.scale });
      })}
      onPointerLeave={live && (() => live.point(null))}
      onTouchMove={onTouchMove} onTouchEnd={() => { pinch.current = null; }}
      onDragOver={(e) => {
        if (![IMAGE_DRAG_TYPE, "Files"].some((type) => e.dataTransfer.types.includes(type))) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "copy";
        setGhost(pointOf(e));
      }}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setGhost(null)}
      onDrop={drop}>
      <div className="canvas-inner" role="application" aria-label={`Board canvas for ${board.name}. Use the Layers list to choose items with the keyboard.`}>
        <Stage width={box.width} height={box.height} x={view.x} y={view.y} scaleX={view.scale} scaleY={view.scale} draggable
          onDragStart={(e) => { if (e.target === e.target.getStage()) touched.current = true; }}
          onDragMove={(e) => { if (pinch.current) e.target.stopDrag(); }}
          onDragEnd={(e) => {
            const stage = e.target.getStage();
            if (stage && e.target === stage) setView((v) => ({ ...v, x: stage.x(), y: stage.y() }));
          }}
          onWheel={(e) => {
            e.evt.preventDefault();
            const at = e.target.getStage()?.getPointerPosition();
            if (e.evt.ctrlKey || e.evt.metaKey) {
              if (at) zoomAt(Math.exp(-e.evt.deltaY * 0.004), at);
            } else {
              touched.current = true;
              const [dx, dy] = e.evt.shiftKey && !e.evt.deltaX ? [e.evt.deltaY, 0] : [e.evt.deltaX, e.evt.deltaY];
              setView((v) => ({ ...v, x: v.x - dx, y: v.y - dy }));
            }
          }}
          onPointerDown={(e) => {
            const onPage = e.target === e.target.getStage() || e.target.name() === "page";
            if (onPage && !panning) onSelect([]);
          }}>
          <Layer listening={false}><CuttingMat width={board.width} height={board.height} /></Layer>
          <Layer ref={layerRef}>
            <Rect name="page" width={board.width} height={board.height} fill={background.color}
              shadowColor="#1f3227" shadowOpacity={0.45} shadowBlur={26} shadowOffsetY={10} />
            <PartsShape parts={paper} />
            <Group listening={!panning}>
              {elements.filter((e) => !e.hidden).map((e) => (
                <Group key={e.id} id={e.id} x={(pickedUp.current.get(e.id)?.x ?? e.x) + e.width / 2} y={(pickedUp.current.get(e.id)?.y ?? e.y) + e.height / 2} offsetX={e.width / 2} offsetY={e.height / 2}
                  rotation={e.rotation} opacity={e.opacity} draggable={!e.locked}
                  onPointerDown={(event) => {
                    if (event.evt.shiftKey) onSelect(selected.includes(e.id) ? selected.filter((id) => id !== e.id) : [...selected, e.id]);
                    else if (!selected.includes(e.id)) onSelect([e.id]);
                  }}
                  onDblClick={(event) => (e.type === "text" || e.type === "note" ? !e.locked && setEditing(e.id) : onLove?.(e.id, event.evt.clientX, event.evt.clientY))}
                  onDblTap={(event) => {
                    if (e.type === "text" || e.type === "note") return void (!e.locked && setEditing(e.id));
                    const { clientX, clientY } = (event.evt as globalThis.TouchEvent).changedTouches?.[0] ?? event.evt;
                    onLove?.(e.id, clientX, clientY);
                  }}
                  onDragStart={() => { gesture.current++; busy.current.add(e.id); pickedUp.current.set(e.id, { x: e.x, y: e.y }); }}
                  onDragMove={(event) => moved(e, event.currentTarget, usable.length < 2, event.evt.altKey)}
                  onDragEnd={(event) => {
                    const node = event.currentTarget;
                    const { x, y } = keepOnBoard({ ...e, x: node.x() - e.width / 2, y: node.y() - e.height / 2 }, board), at = { x, y };
                    node.position({ x: x + e.width / 2, y: y + e.height / 2 });
                    settled(e.id, { ...e, ...at });
                    pickedUp.current.delete(e.id);
                    busy.current.delete(e.id);
                    editElements([e.id], (old) => ({ ...old, ...at }), `drag-${gesture.current}`);
                    setGuides({ x: null, y: null });
                    held.current.delete(e.id);
                    live?.move(held.current);
                  }}
                  onTransformEnd={() => { busy.current.delete(e.id); held.current.delete(e.id); live?.move(held.current); }}
                  onTransform={(event) => resized(e, event.currentTarget)}>
                  <Settle active={!firstIds.current.has(e.id)} width={e.width} height={e.height} onMove={refreshHandles}>
                    <Content element={e} images={images} editing={e.id === editing} />
                  </Settle>
                </Group>
              ))}
            </Group>
            {elements.filter((e) => e.cameTrue && !e.hidden).map((e) => <Stamp key={e.id} element={e} board={board} lands={!firstStamps.current.has(e.id)} />)}
          </Layer>
          <Layer listening={!panning}>
            {grid && <PartsShape parts={gridLines} />}
            {guides.x !== null && <Line points={[guides.x, 0, guides.x, board.height]} stroke="#8e1230" strokeWidth={1} strokeScaleEnabled={false} />}
            {guides.y !== null && <Line points={[0, guides.y, board.width, guides.y]} stroke="#8e1230" strokeWidth={1} strokeScaleEnabled={false} />}
            {/* Items may hang over the edge while editing; this shows what will be exported. */}
            <Rect listening={false} width={board.width} height={board.height} stroke="#8fa9d6" strokeWidth={1} strokeScaleEnabled={false} />
            <Transformer ref={handlesRef} onTransformStart={() => { gesture.current++; }}
              keepRatio={lockRatio || onlyText} flipEnabled={false} ignoreStroke
              enabledAnchors={onlyText ? ["top-left", "top-right", "bottom-left", "bottom-right", "middle-left", "middle-right"] : undefined}
              rotationSnaps={[0, 45, 90, 135, 180, 225, 270, 315]} rotationSnapTolerance={4} rotateAnchorOffset={28}
              anchorSize={box.width < 700 ? 16 : 11} anchorCornerRadius={8} anchorStroke="#2456d6" anchorFill="#ffffff" borderStroke="#2456d6" borderStrokeWidth={1.5}
              boundBoxFunc={(before, after) => (Math.abs(after.width) < 8 || Math.abs(after.height) < 8 ? before : after)} />
          </Layer>
        </Stage>
      </div>
      {live && <FriendPointers live={live} view={view} memberIds={memberIds} />}
      {marks?.(layerRef)}
      {children && (
        <div className="stage-middle" style={{ left: view.x + (board.width / 2) * view.scale, top: view.y + (board.height / 2) * view.scale }}>{children}</div>
      )}
      {ghost && ghostImage && (
        <span className="drop-ghost" aria-hidden style={{
          left: view.x + ghost.x * view.scale, top: view.y + ghost.y * view.scale,
          width: ghostImage.width * ghostScale, height: ghostImage.height * ghostScale, backgroundColor: ghostImage.color,
        }} />
      )}
      {written && (written.type === "text" || written.type === "note") && (
        <textarea key={written.id} className="canvas-text" aria-label="Edit text" autoFocus defaultValue={written.text}
          onFocus={(e) => e.currentTarget.select()}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "Escape") e.currentTarget.blur();
          }}
          onBlur={(event) => {
            const text = event.currentTarget.value;
            setEditing(null);
            if (text !== written.text) editElements([written.id], (e) => (e.type === "text" || e.type === "note" ? fitText({ ...e, text }) : e));
          }}
          style={{
            left: view.x + (written.x + written.width / 2) * view.scale,
            top: view.y + (written.y + written.height / 2) * view.scale,
            width: written.width, height: written.height,
            transform: `translate(-50%, -50%) scale(${view.scale}) rotate(${written.rotation}deg)`,
            padding: written.type === "note" ? NOTE_PADDING : 0,
            color: written.type === "note" ? NOTE_INK : written.color,
            textAlign: written.type === "note" ? "left" : written.align,
            fontFamily: fontFamily(written.type === "note" ? written.font ?? "sans" : written.font),
            fontSize: written.type === "note" ? NOTE_SIZE : written.fontSize,
            fontStyle: written.type === "text" && written.italic ? "italic" : "normal",
            fontWeight: written.type === "text" ? written.weight ?? 400 : 400,
            lineHeight: written.type === "text" ? written.lineHeight ?? LINE_HEIGHT : LINE_HEIGHT,
          }} />
      )}
    </div>
  );
}
