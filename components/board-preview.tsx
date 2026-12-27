"use client";

import { useId } from "react";
import { Parts } from "@/components/parts";
import { STAMP, stampSpot } from "@/lib/came-true";
import { cutPart, shownPart, WHOLE } from "@/lib/crop";
import { cutOutline, fitBox, photoBox } from "@/lib/frames";
import { materialParts, paperParts } from "@/lib/materials";
import { shapePath } from "@/lib/shapes";
import { photoSticker, stickerPath, stickerUrl } from "@/lib/stickers";
import type { Board, BoardElement, ImageAsset, Library } from "@/lib/types";
import { useImageUrl } from "@/lib/uploads";

function PreviewImage({ image, element: e }: { image: ImageAsset; element: Extract<BoardElement, { type: "image" }> }) {
  const url = useImageUrl(image.thumbUrl);
  const id = useId();
  const box = photoBox(e.frame, e.width, e.height);
  const cut = cutOutline(e.frame, e.width, e.height);
  const whole = e.fit === "fit";
  const part = whole ? cutPart(image, e.cut) : shownPart(image, box, e);
  return (
    <>
      {(e.frame === "print" || e.frame === "polaroid") && <rect width={e.width} height={e.height} fill="#fffdfa" />}
      {cut && <clipPath id={id}><path d={cut} /></clipPath>}
      <g clipPath={cut ? `url(#${id})` : undefined}>
        {!url && <rect {...box} fill={image.color} />}
        {url && (
          <svg {...(whole ? fitBox(part, box) : box)} viewBox={`${part.x} ${part.y} ${part.width} ${part.height}`} preserveAspectRatio="none">
            <image href={url} width={image.width} height={image.height} preserveAspectRatio="none" />
          </svg>
        )}
      </g>
      {e.frame === "thin" && <ThinLine {...e} />}
    </>
  );
}
const ThinLine = ({ width, height }: { width: number; height: number }) => {
  const line = Math.max(2, Math.min(width, height) * 0.008);
  return <rect x={line / 2} y={line / 2} width={width - line} height={height - line} fill="none" stroke="#493024" strokeWidth={line} />;
};

function PreviewElement({ element: e, images }: { element: BoardElement; images: Library["images"] }) {
  switch (e.type) {
    case "image":
      return images[e.imageId] ? <PreviewImage image={images[e.imageId]} element={e} /> : null;
    case "shape": {
      const line = e.border && e.border.width > 0 ? { stroke: e.border.color, strokeWidth: e.border.width } : {};
      const inset = e.border?.width ? e.border.width / 2 : 0;
      const path = shapePath(e.shape);
      if (path) return <path d={path} fill={e.color} transform={`scale(${e.width / 100} ${e.height / 100})`} {...line} {...(line.strokeWidth && { strokeWidth: line.strokeWidth / (Math.sqrt(e.width * e.height) / 100) })} />;
      return e.shape === "ellipse"
        ? <ellipse cx={e.width / 2} cy={e.height / 2} rx={Math.max(0, e.width / 2 - inset)} ry={Math.max(0, e.height / 2 - inset)} fill={e.color} {...line} />
        : <rect x={inset} y={inset} width={Math.max(0, e.width - inset * 2)} height={Math.max(0, e.height - inset * 2)} rx={e.radius} fill={e.color} {...line} />;
    }
    case "sticker":
      if (photoSticker(e.sticker)) {
        const { x, y, width, height } = e.cut ?? WHOLE;
        return (
          <svg width={e.width} height={e.height} viewBox={`${x} ${y} ${width} ${height}`} preserveAspectRatio="none">
            <image href={stickerUrl(e.sticker)} width={1} height={1} preserveAspectRatio="none" />
          </svg>
        );
      }
      return <path d={stickerPath(e.sticker)} fill={e.color} transform={`scale(${e.width / 100} ${e.height / 100})`} />;
    case "material":
      return <Parts parts={materialParts(e.material, e.width, e.height, e.color)} />;
    case "note":
    case "text": {
      const text = e.type === "text";
      return (
        <>
          {!text && <rect width={e.width} height={e.height} fill={e.color} />}
          {!text && <Parts parts={paperParts(e.paper ?? "plain", e.width, e.height, 26)} />}
          <foreignObject width={e.width} height={e.height}>
            <div style={{
              height: "100%", overflow: "hidden", whiteSpace: "pre-wrap", overflowWrap: "break-word",
              padding: text ? 0 : NOTE_PADDING,
              color: text ? e.color : NOTE_INK,
              font: text
                ? `${e.italic ? "italic " : ""}${e.weight ?? 400} ${e.fontSize}px/${e.lineHeight ?? LINE_HEIGHT} var(--font-${e.font})`
                : `${NOTE_SIZE}px/${LINE_HEIGHT} var(--font-${e.font ?? "sans"})`,
              textAlign: text ? e.align : "left",
            }}>{e.text}</div>
          </foreignObject>
        </>
      );
    }
  }
}

/** Shared with the editor, so previews match. */
export const NOTE_PADDING = 22;
export const NOTE_SIZE = 28;
export const NOTE_INK = "#292520";
export const LINE_HEIGHT = 1.2;

function Stamp({ element, board }: { element: BoardElement; board: Board }) {
  const { x, y, size, rotation } = stampSpot(element, board);
  return <g transform={`rotate(${element.rotation} ${element.x + element.width / 2} ${element.y + element.height / 2}) translate(${element.x + x} ${element.y + y}) rotate(${rotation}) scale(${size / 100}) translate(-50 -50)`}><Parts parts={STAMP} /></g>;
}

/** Draws a board at any size. SVG scales the board's own units for us. */
export function BoardPreview({ board, images }: { board: Board; images: Library["images"] }) {
  return (
    <svg viewBox={`0 0 ${board.width} ${board.height}`} role="img" aria-label={`Preview of ${board.name}`} className="board-preview">
      <svg width={board.width} height={board.height}>
        <rect width="100%" height="100%" fill={board.background.color} />
        <Parts parts={paperParts(board.background.pattern, board.width, board.height)} />
        {board.elements.filter((e) => !e.hidden).map((e) => (
          <g key={e.id} opacity={e.opacity} transform={`rotate(${e.rotation} ${e.x + e.width / 2} ${e.y + e.height / 2}) translate(${e.x} ${e.y})`}>
            <PreviewElement element={e} images={images} />
          </g>
        ))}
        {board.elements.filter((e) => e.cameTrue && !e.hidden).map((e) => <Stamp key={`stamp-${e.id}`} element={e} board={board} />)}
      </svg>
    </svg>
  );
}
