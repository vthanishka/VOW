"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { ImagePlus, Undo2 } from "lucide-react";
import { Dialog } from "@/components/dialog";
import { boxOf, dropCrumbs, findBackground, solidness, type Pixels, type Tap } from "@/lib/cutout";
import { keepSticker } from "@/lib/my-stickers";
import { UserError } from "@/lib/names";
import { shapePath, SHAPES } from "@/lib/shapes";
import type { ImageAsset } from "@/lib/types";
import { saveUpload } from "@/lib/uploads";
import { changeLibrary } from "@/lib/use-library";

const WORK = 640;
const CUTS = ["heart", "ellipse", "scallop", "star", "arch"];
type Cut = "background" | "whole" | string;

function newCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
}

async function open(file: File): Promise<Pixels> {
  const bitmap = await createImageBitmap(file).catch(() => { throw new UserError("This browser can’t open that picture. Try a JPG or PNG."); });
  const scale = Math.min(1, WORK / Math.max(bitmap.width, bitmap.height));
  const canvas = newCanvas(bitmap.width * scale, bitmap.height * scale), context = canvas.getContext("2d", { willReadFrequently: true })!;
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

/** The photo with the unwanted part taken off, the same size as before. Null if nothing would be left. */
function cutPhoto(photo: Pixels, cut: Cut, reach: number, taps: Tap[]) {
  const { width, height } = photo, canvas = newCanvas(width, height), context = canvas.getContext("2d", { willReadFrequently: true })!;
  const picture = new ImageData(new Uint8ClampedArray(photo.data), width, height);
  if (cut === "background") {
    const alpha = solidness(dropCrumbs(findBackground(photo, reach, taps), width, height), width, height);
    for (let i = 0; i < alpha.length; i++) picture.data[i * 4 + 3] = Math.min(picture.data[i * 4 + 3], alpha[i]);
  }
  context.putImageData(picture, 0, 0);
  if (cut !== "background" && cut !== "whole") {
    const side = Math.min(width, height), outline = new Path2D(), path = shapePath(cut);
    const place = new DOMMatrix().translate((width - side) / 2, (height - side) / 2).scale(side / 100);
    const shape = new Path2D(path);
    if (!path) shape.ellipse(50, 50, 48, 48, 0, 0, Math.PI * 2);
    outline.addPath(shape, place);
    context.globalCompositeOperation = "destination-in";
    context.fill(outline);
  }
  const { data } = context.getImageData(0, 0, width, height), alpha = new Uint8ClampedArray(width * height);
  for (let i = 0; i < alpha.length; i++) alpha[i] = data[i * 4 + 3];
  const box = boxOf(alpha, width, height);
  return box && { canvas, box };
}

/** Trims it, and puts the white edge of a real sticker round it. */
function finish({ canvas, box }: NonNullable<ReturnType<typeof cutPhoto>>, edge: boolean) {
  const line = edge ? Math.max(4, Math.max(box.width, box.height) * 0.026) : 0, room = Math.ceil(line * 1.8);
  const done = newCanvas(box.width + room * 2, box.height + room * 2), context = done.getContext("2d")!;
  const [x, y] = [room - box.x, room - box.y];
  if (edge) {
    const white = newCanvas(done.width, done.height), paint = white.getContext("2d")!;
    for (let i = 0; i < 40; i++) paint.drawImage(canvas, x + Math.cos((i * Math.PI) / 20) * line, y + Math.sin((i * Math.PI) / 20) * line);
    paint.globalCompositeOperation = "source-in";
    paint.fillStyle = "#fff";
    paint.fillRect(0, 0, white.width, white.height);
    context.shadowColor = "#0000004d";
    context.shadowBlur = line * 0.7;
    context.shadowOffsetY = line * 0.25;
    context.drawImage(white, 0, 0);
    context.shadowColor = "transparent";
  }
  context.drawImage(canvas, x, y);
  return done;
}

/** Turns one of your own photos into a sticker. The photo never leaves the browser. */
export function StickerMaker({ onDone, onClose }: { onDone: (image: ImageAsset) => void; onClose: () => void }) {
  const [photo, setPhoto] = useState<Pixels | null>(null);
  const [cut, setCut] = useState<Cut>("background");
  const [reach, setReach] = useState(14);
  const [taps, setTaps] = useState<Tap[]>([]);
  const [edge, setEdge] = useState(true);
  const [empty, setEmpty] = useState(false);
  const [problem, setProblem] = useState("");
  const [saving, setSaving] = useState(false);
  const view = useRef<HTMLCanvasElement>(null);
  const file = useRef<HTMLInputElement>(null);

  // The photo stays where it is while it's being cut, so a tap lands where it looks like it does.
  useEffect(() => {
    if (!photo) return;
    const timer = setTimeout(() => {
      const result = cutPhoto(photo, cut, reach, taps), canvas = view.current!;
      canvas.width = photo.width;
      canvas.height = photo.height;
      setEmpty(!result);
      if (!result) return;
      const { box } = result, done = finish(result, edge), room = (done.width - box.width) / 2;
      canvas.getContext("2d")!.drawImage(done, box.x - room, box.y - room);
    }, 40);
    return () => clearTimeout(timer);
  }, [photo, cut, reach, taps, edge]);

  async function choose(chosen: File | undefined) {
    if (!chosen) return;
    setProblem("");
    try {
      setPhoto(await open(chosen));
      setTaps([]);
      setCut("background");
    } catch (error) {
      setProblem(error instanceof UserError ? error.message : "That photo couldn’t be opened.");
    }
  }

  function tap(event: PointerEvent<HTMLCanvasElement>) {
    if (cut !== "background") return;
    const box = event.currentTarget.getBoundingClientRect();
    setTaps([...taps, { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height }]);
  }

  async function save() {
    const result = photo && cutPhoto(photo, cut, reach, taps);
    if (!result) return;
    setSaving(true);
    try {
      const blob = await new Promise<Blob | null>((resolve) => finish(result, edge).toBlob(resolve, "image/png"));
      if (!blob) throw new UserError("The sticker couldn’t be made. Try a smaller photo.");
      const image = await saveUpload(new File([blob], "My sticker.png", { type: "image/png" }));
      const failed = changeLibrary((library) => keepSticker(library, image));
      if (failed) throw new UserError(failed);
      onDone(image);
    } catch (error) {
      setProblem(error instanceof UserError ? error.message : "The sticker couldn’t be saved.");
      setSaving(false);
    }
  }

  return (
    <Dialog title="Make your own sticker" onClose={onClose}>
      <div className="maker">
        <input ref={file} type="file" accept="image/*" hidden aria-label="Photo for the sticker" onChange={(e) => { void choose(e.target.files?.[0]); e.target.value = ""; }} />
        {!photo && (
          <button type="button" className="maker-drop" onClick={() => file.current?.click()}
            onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void choose(e.dataTransfer.files[0]); }}>
            <ImagePlus size={30} aria-hidden /> Choose a photo
            <small>One clear thing on a plain background cuts out best.</small>
          </button>
        )}
        {photo && (
          <>
            <div className="maker-view" data-tap={cut === "background" || undefined}>
              <canvas ref={view} role="img" aria-label="Your sticker so far" onPointerDown={tap} />
              {empty && <p>Nothing is left. Move the slider back a little.</p>}
            </div>
            <div className="maker-cuts" role="group" aria-label="How to cut it">
              <button type="button" aria-pressed={cut === "background"} onClick={() => setCut("background")}>Cut it out</button>
              {CUTS.map((id) => (
                <button key={id} type="button" className="maker-shape" aria-label={`Cut to a ${SHAPES.find((s) => s.id === id)!.label.toLowerCase()}`} title={SHAPES.find((s) => s.id === id)!.label} aria-pressed={cut === id} onClick={() => setCut(id)}>
                  <svg viewBox="0 0 100 100" aria-hidden>{shapePath(id) ? <path d={shapePath(id)} /> : <circle cx="50" cy="50" r="46" />}</svg>
                </button>
              ))}
              <button type="button" aria-pressed={cut === "whole"} onClick={() => setCut("whole")}>Whole</button>
            </div>
            {cut === "background" && (
              <>
                <label className="maker-reach">Take away less or more<input type="range" min={0} max={70} value={reach} onChange={(e) => setReach(Number(e.target.value))} /></label>
                <p className="maker-tip">Bits left over? Tap them on the picture.
                  {taps.length > 0 && <button type="button" onClick={() => setTaps(taps.slice(0, -1))}><Undo2 size={15} aria-hidden /> Undo tap</button>}
                </p>
              </>
            )}
            <label className="maker-edge"><input type="checkbox" checked={edge} onChange={(e) => setEdge(e.target.checked)} /> White sticker edge</label>
          </>
        )}
        {problem && <p role="alert" className="error">{problem}</p>}
        <div className="actions">
          {photo && <button type="button" onClick={() => file.current?.click()}>Another photo</button>}
          <button type="button" onClick={onClose}>Cancel</button>
          {photo && <button type="button" className="primary" disabled={empty || saving} onClick={() => void save()}>{saving ? "Saving…" : "Make sticker"}</button>}
        </div>
      </div>
    </Dialog>
  );
}
