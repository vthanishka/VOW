"use client";

import Konva from "konva";
import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type DragEvent, type ReactNode, type Ref } from "react";
import { flushSync } from "react-dom";
import { Ellipse, Group, Image as KonvaImage, Layer, Line, Path, Rect, Shape, Stage, Text, Transformer } from "react-konva";
import { DOT_COLOR, DOT_GAP, LINE_HEIGHT, NOTE_INK, NOTE_PADDING, NOTE_SIZE } from "@/components/board-preview";
import { IMAGE_DRAG_TYPE } from "@/components/editor/drag";
import { fitText, fontFamily } from "@/components/editor/text";
import { stickerPath } from "@/lib/stickers";
import type { BoardBackground, BoardElement, ImageAsset } from "@/lib/types";
import { useImageUrl } from "@/lib/uploads";

export type CanvasControls = {
  zoomBy(factor: number): void;
  fit(): void;
  /** A PNG of just the board, at its full size. */
  picture(): Promise<Blob | null>;
};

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

function Photo({ asset, width, height }: { asset: ImageAsset | undefined; width: number; height: number }) {
  const { image, missing } = useLoadedImage(asset?.fullUrl ?? "");
  if (!image) {
    return (
      <>
        <Rect width={width} height={height} fill={asset?.color ?? "#ead8c9"} />
        {missing && <Text text="This image couldn’t load" width={width} height={height} align="center" verticalAlign="middle" fontSize={20} fill={NOTE_INK} />}
      </>
    );
  }
  // Fill the frame and trim the overflow, so changing a photo's shape crops it.
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight) || 1;
  const crop = { width: width / scale, height: height / scale };
  return (
    <KonvaImage image={image} width={width} height={height}
      crop={{ ...crop, x: (image.naturalWidth - crop.width) / 2, y: (image.naturalHeight - crop.height) / 2 }} />
  );
}

function Content({ element: e, images, editing }: { element: BoardElement; images: Record<string, ImageAsset>; editing: boolean }) {
  const { width, height } = e;
  switch (e.type) {
    case "image":
      return <Photo asset={images[e.imageId]} width={width} height={height} />;
    case "shape":
      return e.shape === "ellipse"
        ? <Ellipse x={width / 2} y={height / 2} radiusX={width / 2} radiusY={height / 2} fill={e.color} />
        : <Rect width={width} height={height} fill={e.color} />;
    case "sticker":
      return (
        <>
          <Rect width={width} height={height} />
          <Path data={stickerPath(e.sticker)} scaleX={width / 100} scaleY={height / 100} fill={e.color} />
        </>
      );
    case "note":
      return (
        <>
          <Rect width={width} height={height} fill={e.color} shadowColor="#493024" shadowOpacity={0.22} shadowBlur={18} shadowOffsetY={8} />
          <Text visible={!editing} text={e.text} width={width} height={height} padding={NOTE_PADDING} fontSize={NOTE_SIZE}
            lineHeight={LINE_HEIGHT} fontFamily={fontFamily("sans")} fill={NOTE_INK} />
        </>
      );
    case "text":
      return (
        <>
          <Rect width={width} height={height} fill="transparent" />
          <Text visible={!editing} text={e.text} width={width} fontSize={e.fontSize} lineHeight={LINE_HEIGHT} align={e.align}
            fontFamily={fontFamily(e.font)} fontStyle={e.italic ? "italic" : "normal"} fill={e.color} />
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

export default function Canvas({ ref, board, elements, background, images, selected, onSelect, editElements, onDropImage, onDropFiles, lockRatio }: {
  ref: Ref<CanvasControls>;
  board: { width: number; height: number; name: string };
  elements: BoardElement[];
  background: BoardBackground;
  images: Record<string, ImageAsset>;
  selected: string[];
  onSelect: (ids: string[]) => void;
  editElements: (ids: string[], change: (e: BoardElement) => BoardElement, step?: string | null) => void;
  onDropImage: (id: string, at: { x: number; y: number }) => void;
  onDropFiles: (files: File[], at: { x: number; y: number }) => void;
  lockRatio: boolean;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<Konva.Layer>(null);
  const handlesRef = useRef<Konva.Transformer>(null);
  const [box, setBox] = useState({ width: 0, height: 0 });
  const [view, setView] = useState({ x: 0, y: 0, scale: 1 });
  const touched = useRef(false);
  const gesture = useRef(0);
  const firstIds = useRef(new Set(elements.map((e) => e.id)));
  const [editing, setEditing] = useState<string | null>(null);
  const [dropping, setDropping] = useState(false);
  const [guides, setGuides] = useState({ x: false, y: false });

  const fitIn = useCallback((width: number, height: number) => {
    const scale = Math.max(0.05, Math.min((width - 80) / board.width, (height - 80) / board.height));
    setView({ scale, x: (width - board.width * scale) / 2, y: (height - board.height * scale) / 2 });
  }, [board.width, board.height]);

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

  const zoomAt = useCallback((factor: number, at: { x: number; y: number }) => {
    touched.current = true;
    setView((v) => {
      const scale = Math.max(0.05, Math.min(6, v.scale * factor));
      const by = scale / v.scale;
      return { scale, x: at.x - (at.x - v.x) * by, y: at.y - (at.y - v.y) * by };
    });
  }, []);

  useImperativeHandle(ref, () => ({
    zoomBy: (factor) => zoomAt(factor, { x: box.width / 2, y: box.height / 2 }),
    fit: () => {
      touched.current = false;
      fitIn(box.width, box.height);
    },
    async picture() {
      const layer = layerRef.current;
      const stage = layer?.getStage();
      if (!layer || !stage) return null;
      // Draw at actual size, then put the view back before the browser repaints.
      const before = { x: stage.x(), y: stage.y(), scaleX: stage.scaleX(), scaleY: stage.scaleY() };
      stage.setAttrs({ x: 0, y: 0, scaleX: 1, scaleY: 1 });
      let canvas: HTMLCanvasElement;
      try {
        canvas = layer.toCanvas({ x: 0, y: 0, width: board.width, height: board.height, pixelRatio: 1 });
      } finally {
        stage.setAttrs(before);
      }
      return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    },
  }), [box, view, board.width, board.height, fitIn, zoomAt]);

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
  const onlyText = usable.length === 1 && usable[0].type === "text";

  function resized(element: BoardElement, node: Konva.Node) {
    const sx = Math.abs(node.scaleX()), sy = Math.abs(node.scaleY());
    const anchor = handlesRef.current?.getActiveAnchor() ?? "";
    node.scale({ x: 1, y: 1 });
    const width = Math.max(MIN_SIDE, element.width * sx), height = Math.max(MIN_SIDE, element.height * sy);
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
    flushSync(() => editElements([element.id], () => ({ ...next, ...at }), `resize-${gesture.current}`));
  }

  function dragged(element: BoardElement, node: Konva.Node, alone: boolean) {
    if (!alone) return;
    const reach = SNAP / view.scale;
    const x = Math.abs(node.x() - board.width / 2) < reach, y = Math.abs(node.y() - board.height / 2) < reach;
    if (x) node.x(board.width / 2);
    if (y) node.y(board.height / 2);
    if (x !== guides.x || y !== guides.y) setGuides({ x, y });
  }

  function drop(event: DragEvent) {
    event.preventDefault();
    setDropping(false);
    const id = event.dataTransfer.getData(IMAGE_DRAG_TYPE);
    const rect = boxRef.current?.getBoundingClientRect();
    if (!rect) return;
    const at = { x: (event.clientX - rect.left - view.x) / view.scale, y: (event.clientY - rect.top - view.y) / view.scale };
    if (id) onDropImage(id, at);
    else if (event.dataTransfer.files.length) onDropFiles([...event.dataTransfer.files], at);
  }

  const written = elements.find((e) => e.id === editing);

  return (
    <div ref={boxRef} className="canvas" data-dropping={dropping || undefined}
      onDragOver={(e) => {
        if (![IMAGE_DRAG_TYPE, "Files"].some((type) => e.dataTransfer.types.includes(type))) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "copy";
        setDropping(true);
      }}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setDropping(false)}
      onDrop={drop}>
      <div className="canvas-inner" role="application" aria-label={`Board canvas for ${board.name}. Use the Layers list to choose items with the keyboard.`}>
        <Stage width={box.width} height={box.height} x={view.x} y={view.y} scaleX={view.scale} scaleY={view.scale} draggable
          onDragStart={(e) => { if (e.target === e.target.getStage()) touched.current = true; }}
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
            if (onPage) onSelect([]);
          }}>
          <Layer ref={layerRef}>
            <Rect name="page" width={board.width} height={board.height} fill={background.color}
              shadowColor="#493024" shadowOpacity={0.3} shadowBlur={36} shadowOffsetY={12} />
            {background.pattern === "dots" && (
              <Shape listening={false} fill={DOT_COLOR} sceneFunc={(context, shape) => {
                context.beginPath();
                for (let y = DOT_GAP / 2; y < board.height; y += DOT_GAP) {
                  for (let x = DOT_GAP / 2; x < board.width; x += DOT_GAP) {
                    context.moveTo(x + 2.5, y);
                    context.arc(x, y, 2.5, 0, Math.PI * 2, false);
                  }
                }
                context.fillShape(shape);
              }} />
            )}
            {elements.filter((e) => !e.hidden).map((e) => (
              <Group key={e.id} id={e.id} x={e.x + e.width / 2} y={e.y + e.height / 2} offsetX={e.width / 2} offsetY={e.height / 2}
                rotation={e.rotation} opacity={e.opacity} draggable={!e.locked}
                onPointerDown={(event) => {
                  if (event.evt.shiftKey) onSelect(selected.includes(e.id) ? selected.filter((id) => id !== e.id) : [...selected, e.id]);
                  else if (!selected.includes(e.id)) onSelect([e.id]);
                }}
                onDblClick={() => (e.type === "text" || e.type === "note") && !e.locked && setEditing(e.id)}
                onDblTap={() => (e.type === "text" || e.type === "note") && !e.locked && setEditing(e.id)}
                onDragStart={() => { gesture.current++; }}
                onDragMove={(event) => dragged(e, event.currentTarget, usable.length < 2)}
                onDragEnd={(event) => {
                  const node = event.currentTarget;
                  const at = { x: node.x() - e.width / 2, y: node.y() - e.height / 2 };
                  editElements([e.id], (old) => ({ ...old, ...at }), `drag-${gesture.current}`);
                  setGuides({ x: false, y: false });
                }}
                onTransform={(event) => resized(e, event.currentTarget)}>
                <Settle active={!firstIds.current.has(e.id)} width={e.width} height={e.height} onMove={refreshHandles}>
                  <Content element={e} images={images} editing={e.id === editing} />
                </Settle>
              </Group>
            ))}
          </Layer>
          <Layer>
            {guides.x && <Line points={[board.width / 2, 0, board.width / 2, board.height]} stroke="#a3271f" strokeWidth={1} strokeScaleEnabled={false} />}
            {guides.y && <Line points={[0, board.height / 2, board.width, board.height / 2]} stroke="#a3271f" strokeWidth={1} strokeScaleEnabled={false} />}
            {/* Items may hang over the edge while editing; this shows what will be exported. */}
            <Rect listening={false} width={board.width} height={board.height} stroke="#b9a18f" strokeWidth={1} strokeScaleEnabled={false} />
            <Transformer ref={handlesRef} onTransformStart={() => { gesture.current++; }}
              keepRatio={lockRatio || onlyText} flipEnabled={false} ignoreStroke
              enabledAnchors={onlyText ? ["top-left", "top-right", "bottom-left", "bottom-right", "middle-left", "middle-right"] : undefined}
              rotationSnaps={[0, 45, 90, 135, 180, 225, 270, 315]} rotationSnapTolerance={4} rotateAnchorOffset={28}
              anchorSize={11} anchorCornerRadius={6} anchorStroke="#493024" anchorFill="#fbf7f1" borderStroke="#754a35" borderStrokeWidth={1.5}
              boundBoxFunc={(before, after) => (Math.abs(after.width) < 8 || Math.abs(after.height) < 8 ? before : after)} />
          </Layer>
        </Stage>
      </div>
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
            fontFamily: fontFamily(written.type === "note" ? "sans" : written.font),
            fontSize: written.type === "note" ? NOTE_SIZE : written.fontSize,
            fontStyle: written.type === "text" && written.italic ? "italic" : "normal",
            lineHeight: LINE_HEIGHT,
          }} />
      )}
    </div>
  );
}
