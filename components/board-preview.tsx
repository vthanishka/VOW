"use client";

import { useId } from "react";
import { stickerPath } from "@/lib/stickers";
import type { Board, BoardElement, ImageAsset, Library } from "@/lib/types";
import { useImageUrl } from "@/lib/uploads";

function PreviewImage({ image, element: e }: { image: ImageAsset; element: BoardElement }) {
  const url = useImageUrl(image.thumbUrl);
  if (!url) return <rect x={e.x} y={e.y} width={e.width} height={e.height} fill={image.color} />;
  return <image href={url} x={e.x} y={e.y} width={e.width} height={e.height} preserveAspectRatio="xMidYMid slice" />;
}

function PreviewElement({ element: e, images }: { element: BoardElement; images: Library["images"] }) {
  switch (e.type) {
    case "image":
      return images[e.imageId] ? <PreviewImage image={images[e.imageId]} element={e} /> : null;
    case "shape":
      return e.shape === "ellipse"
        ? <ellipse cx={e.x + e.width / 2} cy={e.y + e.height / 2} rx={e.width / 2} ry={e.height / 2} fill={e.color} />
        : <rect x={e.x} y={e.y} width={e.width} height={e.height} fill={e.color} />;
    case "sticker":
      return <path d={stickerPath(e.sticker)} fill={e.color} transform={`translate(${e.x} ${e.y}) scale(${e.width / 100} ${e.height / 100})`} />;
    case "note":
    case "text": {
      const text = e.type === "text";
      return (
        <foreignObject x={e.x} y={e.y} width={e.width} height={e.height}>
          <div style={{
            height: "100%", overflow: "hidden", whiteSpace: "pre-wrap", overflowWrap: "break-word",
            background: text ? undefined : e.color,
            padding: text ? 0 : NOTE_PADDING,
            color: text ? e.color : NOTE_INK,
            font: text ? `${e.italic ? "italic " : ""}${e.fontSize}px/${LINE_HEIGHT} var(--${e.font})` : `${NOTE_SIZE}px/${LINE_HEIGHT} var(--sans)`,
            textAlign: text ? e.align : "left",
          }}>{e.text}</div>
        </foreignObject>
      );
    }
  }
}

/** Shared with the editor, so previews match. */
export const NOTE_PADDING = 22;
export const NOTE_SIZE = 28;
export const NOTE_INK = "#292520";
export const LINE_HEIGHT = 1.2;
export const DOT_GAP = 32;
export const DOT_COLOR = "#b9a18f";

/** Draws a board at any size. SVG scales the board's own units for us. */
export function BoardPreview({ board, images }: { board: Board; images: Library["images"] }) {
  const dots = useId();
  return (
    <svg viewBox={`0 0 ${board.width} ${board.height}`} role="img" aria-label={`Preview of ${board.name}`} className="board-preview">
      <svg width={board.width} height={board.height}>
        <rect width="100%" height="100%" fill={board.background.color} />
        {board.background.pattern === "dots" && (
          <>
            <pattern id={dots} width={DOT_GAP} height={DOT_GAP} patternUnits="userSpaceOnUse">
              <circle cx={DOT_GAP / 2} cy={DOT_GAP / 2} r="2.5" fill={DOT_COLOR} />
            </pattern>
            <rect width="100%" height="100%" fill={`url(#${dots})`} />
          </>
        )}
        {board.elements.filter((e) => !e.hidden).map((e) => (
          <g key={e.id} opacity={e.opacity} transform={`rotate(${e.rotation} ${e.x + e.width / 2} ${e.y + e.height / 2})`}>
            <PreviewElement element={e} images={images} />
          </g>
        ))}
      </svg>
    </svg>
  );
}
