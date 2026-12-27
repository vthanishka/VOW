"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { Download } from "lucide-react";
import { littleHearts } from "@/components/cute";
import { Dialog } from "@/components/dialog";
import { saveFile } from "@/lib/save-file";
import type { Board } from "@/lib/types";
import { drawScale, fillPart, fitPlace, mainColours, PHONE, slides, startsFilled } from "@/lib/wallpaper";

type Picture = HTMLCanvasElement;
const canvasOf = (width: number, height: number) => Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round(width)), height: Math.max(1, Math.round(height)) });

/** The board very out of focus. Shrinking it and growing it again works in every browser, unlike a blur filter. */
function blurred(picture: Picture): Picture {
  const { x, y, width, height } = fillPart(picture, 0.5);
  let from: Picture = canvasOf(18, 39);
  from.getContext("2d")!.drawImage(shrunk(picture), (x / picture.width) * 160, (y / picture.height) * 160, (width / picture.width) * 160, (height / picture.height) * 160, 0, 0, 18, 39);
  for (const wide of [54, 160, 480]) {
    const to = canvasOf(wide, (wide * 39) / 18), context = to.getContext("2d")!;
    context.imageSmoothingQuality = "high";
    context.drawImage(from, 0, 0, to.width, to.height);
    from = to;
  }
  return from;
}
function shrunk(picture: Picture): Picture {
  const small = canvasOf(160, 160), context = small.getContext("2d")!;
  context.imageSmoothingQuality = "high";
  context.drawImage(picture, 0, 0, 160, 160);
  return small;
}

/** Makes a board fit a phone, and shows how it will look there. */
export function WallpaperDialog({ board, background, picture, onClose, onDone }: {
  board: Board;
  background: string;
  /** Draws the board, so many times its own size. */
  picture: (scale: number) => Promise<Blob | null>;
  onClose: () => void;
  onDone: () => void;
}) {
  const [drawn, setDrawn] = useState<Picture | null>(null);
  const [failed, setFailed] = useState(false);
  const [way, setWay] = useState<"fill" | "fit">(startsFilled(board) ? "fill" : "fit");
  const [part, setPart] = useState(0.5);
  const [behind, setBehind] = useState("blur");
  const [clock, setClock] = useState(true);
  const screen = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ at: number; part: number } | null>(null);
  const moves = slides(board);

  useEffect(() => {
    let current = true;
    (async () => {
      const blob = await picture(drawScale(board));
      if (!blob) throw new Error("no picture");
      const bitmap = await createImageBitmap(blob), copy = canvasOf(bitmap.width, bitmap.height);
      copy.getContext("2d")!.drawImage(bitmap, 0, 0);
      bitmap.close();
      if (current) setDrawn(copy);
    })().catch(() => current && setFailed(true));
    return () => { current = false; };
    // The board can't change while this is open.
  }, []);

  const soft = useMemo(() => drawn && blurred(drawn), [drawn]);
  const colours = useMemo(() => {
    if (!drawn) return [];
    return mainColours(shrunk(drawn).getContext("2d")!.getImageData(0, 0, 160, 160).data, 6, background);
  }, [drawn, background]);

  useEffect(() => {
    const context = screen.current?.getContext("2d");
    if (!context || !drawn || !soft) return;
    context.imageSmoothingQuality = "high";
    context.clearRect(0, 0, PHONE.width, PHONE.height);
    if (way === "fill") {
      const { x, y, width, height } = fillPart(drawn, part);
      return context.drawImage(drawn, x, y, width, height, 0, 0, PHONE.width, PHONE.height);
    }
    if (behind === "blur") {
      context.drawImage(soft, 0, 0, PHONE.width, PHONE.height);
      context.fillStyle = "#ffffff2e";
    } else context.fillStyle = behind;
    context.fillRect(0, 0, PHONE.width, PHONE.height);
    const { x, y, width, height } = fitPlace(board);
    context.save();
    context.shadowColor = "#1a040b66";
    context.shadowBlur = 60;
    context.shadowOffsetY = 24;
    context.fillStyle = "#ffffff";
    context.fillRect(x, y, width, height);
    context.restore();
    context.drawImage(drawn, x, y, width, height);
  }, [drawn, soft, way, part, behind, board]);

  function pull(event: PointerEvent<HTMLCanvasElement>) {
    if (!drag.current || !moves) return;
    const rect = event.currentTarget.getBoundingClientRect(), shown = fillPart(board, 0), across = moves === "across";
    // How far the hidden part reaches, in the pixels on this screen.
    const reach = across ? rect.width * (board.width / shown.width - 1) : rect.height * (board.height / shown.height - 1);
    const by = (across ? event.clientX : event.clientY) - drag.current.at;
    setPart(Math.max(0, Math.min(1, drag.current.part - by / reach)));
  }
  const stop = () => { drag.current = null; };

  function keep(button: HTMLElement) {
    screen.current!.toBlob((blob) => {
      if (!blob) return setFailed(true);
      saveFile(blob, `${board.name} wallpaper`, "png");
      littleHearts(button);
      onDone();
    }, "image/png");
  }

  const now = new Date(), canSlide = way === "fill" && moves !== null;
  return (
    <Dialog title="Phone wallpaper" onClose={onClose}>
      <div className="wallpaper">
        <div className="wallpaper-phone">
          <canvas ref={screen} width={PHONE.width} height={PHONE.height} role="img" aria-label={`${board.name} as a phone wallpaper`} data-slides={canSlide || undefined}
            onPointerDown={(e) => { if (!canSlide || e.button) return; e.currentTarget.setPointerCapture(e.pointerId); drag.current = { at: moves === "across" ? e.clientX : e.clientY, part }; }}
            onPointerMove={pull} onPointerUp={stop} onPointerCancel={stop} />
          {!drawn && <p role="status">{failed ? "" : "Getting it ready…"}</p>}
          {clock && drawn && (
            <div className="wallpaper-clock" aria-hidden>
              <span>{now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</span>
              <b>{now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</b>
            </div>
          )}
        </div>
        <div className="wallpaper-choices">
          {failed && <p role="alert" className="error">The picture couldn’t be made. Close this, wait for the images to load, then try again.</p>}
          <fieldset>
            <legend>How it sits</legend>
            <div className="wallpaper-ways">
              {([["fill", "Fill", "Covers the screen, edges trimmed"], ["fit", "Fit", "The whole board, with a backdrop"]] as const).map(([id, label, about]) => (
                <label key={id}><input type="radio" name="way" checked={way === id} onChange={() => setWay(id)} /><span><strong>{label}</strong><small>{about}</small></span></label>
              ))}
            </div>
          </fieldset>
          {way === "fill" && (moves
            ? <label className="wallpaper-part">Which part shows
                <input type="range" min={0} max={100} value={Math.round(part * 100)} onChange={(e) => setPart(Number(e.target.value) / 100)}
                  aria-valuetext={part < 0.05 ? (moves === "across" ? "Left side" : "Top") : part > 0.95 ? (moves === "across" ? "Right side" : "Bottom") : `${Math.round(part * 100)}%`} />
                <small className="muted">Or drag the picture.</small>
              </label>
            : <p className="muted">Your board is phone-shaped already, so all of it shows.</p>)}
          {way === "fit" && (
            <fieldset>
              <legend>Behind it</legend>
              <div className="wallpaper-behind">
                <button type="button" aria-pressed={behind === "blur"} onClick={() => setBehind("blur")}>Soft blur</button>
                {colours.map((color, i) => <button key={color} type="button" className="swatch" aria-label={i ? `Colour ${i} from your board` : "Your board’s own colour"} title={i ? "From your board" : "Your board’s own colour"} aria-pressed={behind === color} style={{ background: color }} onClick={() => setBehind(color)} />)}
              </div>
            </fieldset>
          )}
          <label className="check"><input type="checkbox" checked={clock} onChange={(e) => setClock(e.target.checked)} /> <span>Show where the clock goes <small className="muted">It isn’t in the download</small></span></label>
        </div>
      </div>
      <div className="actions">
        <button type="button" onClick={onClose}>Close</button>
        <button type="button" className="primary" disabled={!drawn} onClick={(e) => keep(e.currentTarget)}><Download size={16} aria-hidden /> Download</button>
      </div>
    </Dialog>
  );
}
