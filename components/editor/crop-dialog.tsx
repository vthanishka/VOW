"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { RotateCcw } from "lucide-react";
import { Dialog } from "@/components/dialog";
import { currentCut, pullCut, shapeCut, slideCut, WHOLE, type CroppedElement, type Handle, type Size } from "@/lib/crop";
import type { Cut } from "@/lib/types";
import { useImageUrl } from "@/lib/uploads";
import "./crop.css";

const HANDLES: [Handle, string][] = [
  ["nw", "top left corner"], ["n", "top edge"], ["ne", "top right corner"], ["e", "right edge"],
  ["se", "bottom right corner"], ["s", "bottom edge"], ["sw", "bottom left corner"], ["w", "left edge"],
];
const SHAPES: [label: string, ratio: number | null | "own"][] = [["Free", null], ["Original", "own"], ["1:1", 1], ["4:5", 4 / 5], ["3:4", 3 / 4], ["16:9", 16 / 9]];
const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** Choose which part of a picture shows. The rest is only hidden, so it can always come back. */
export function CropDialog({ element, url: address, title, onApply, onClose }: {
  element: CroppedElement;
  url: string;
  title: string;
  onApply: (photo: Size, cut: Cut) => void;
  onClose: () => void;
}) {
  const url = useImageUrl(address);
  const [photo, setPhoto] = useState<Size | null>(null);
  const [failed, setFailed] = useState(false);
  const [cut, setCut] = useState<Cut>(WHOLE);
  const [shape, setShape] = useState("Free");
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; cut: Cut; handle: Handle | null } | null>(null);

  const chosen = SHAPES.find(([label]) => label === shape)![1];
  const ratio = chosen === "own" ? photo && photo.width / photo.height : chosen;
  const move = (from: Cut, handle: Handle | null, dx: number, dy: number) =>
    setCut(handle && photo ? pullCut(from, handle, dx, dy, ratio, photo) : slideCut(from, dx, dy));

  function start(event: PointerEvent<HTMLElement>, handle: Handle | null) {
    if (event.button) return;
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, y: event.clientY, cut, handle };
  }
  function pull(event: PointerEvent) {
    const from = drag.current;
    if (!from) return;
    const { width, height } = stage.current!.getBoundingClientRect();
    move(from.cut, from.handle, (event.clientX - from.x) / width, (event.clientY - from.y) / height);
  }
  const stop = () => { drag.current = null; };
  function key(event: KeyboardEvent, handle: Handle | null) {
    const arrow = ARROWS[event.key];
    if (!arrow) return;
    event.preventDefault();
    event.stopPropagation();
    const step = event.shiftKey ? 0.05 : 0.01;
    move(cut, handle, arrow[0] * step, arrow[1] * step);
  }

  const percent = (n: number) => `${n * 100}%`;
  return (
    <Dialog title="Crop" onClose={onClose}>
      <div className="crop">
        <div className="crop-mat">
          {failed || url === null ? <p role="alert">This picture couldn’t load, so it can’t be cropped right now.</p> : (
            <div ref={stage} className="crop-stage">
              {url && <img src={url} alt={title} draggable={false} onError={() => setFailed(true)} onLoad={(e) => {
                const size = { width: e.currentTarget.naturalWidth, height: e.currentTarget.naturalHeight };
                setPhoto(size);
                setCut(currentCut(element, size));
              }} />}
              {photo && (
                <>
                  <div className="crop-shade" aria-hidden><i style={{ left: percent(cut.x), top: percent(cut.y), width: percent(cut.width), height: percent(cut.height) }} /></div>
                  <div className="crop-box" style={{ left: percent(cut.x), top: percent(cut.y), width: percent(cut.width), height: percent(cut.height) }}
                    role="group" tabIndex={0} aria-label="The part to keep. Arrow keys move it."
                    onPointerDown={(e) => start(e, null)} onPointerMove={pull} onPointerUp={stop} onPointerCancel={stop} onKeyDown={(e) => key(e, null)}>
                    {HANDLES.map(([handle, name]) => (
                      <button key={handle} type="button" className="crop-handle" data-at={handle} aria-label={`Move the ${name}`}
                        onPointerDown={(e) => start(e, handle)} onKeyDown={(e) => key(e, handle)} />
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
        <div className="crop-shapes" role="group" aria-label="Shape">
          {SHAPES.map(([label, value]) => (
            <button key={label} type="button" aria-pressed={shape === label} disabled={!photo} onClick={() => {
              setShape(label);
              const next = value === "own" ? photo!.width / photo!.height : value;
              if (next !== null) setCut(shapeCut(cut, next, photo!));
            }}>{label}</button>
          ))}
        </div>
        <div className="actions">
          <button type="button" className="crop-reset" disabled={!photo} onClick={() => { setShape("Free"); setCut(WHOLE); }}><RotateCcw size={15} aria-hidden /> Reset</button>
          <button type="button" onClick={onClose}>Cancel</button>
          <button type="button" className="primary" disabled={!photo} onClick={() => { onApply(photo!, cut); onClose(); }}>Apply</button>
        </div>
      </div>
    </Dialog>
  );
}
