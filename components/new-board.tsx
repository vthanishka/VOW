"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { FormDialog, nameFrom } from "@/components/dialog";
import { LazyPreview } from "@/components/lazy-preview";
import { BOARD_SIZES, createBoard, MAX_SIDE, MIN_SIDE } from "@/lib/boards";
import { MAX_NAME_LENGTH, UserError } from "@/lib/names";
import "./new-board.css";

/** The templates bring all the starter photos with them, so they're only fetched here. */
type Templates = typeof import("@/lib/templates");

function SizeFields() {
  const [size, setSize] = useState<string>(BOARD_SIZES[0].id);
  return (
    <>
      <label>Size
        <select name="size" value={size} onChange={(e) => setSize(e.target.value)}>
          {BOARD_SIZES.map((s) => <option key={s.id} value={s.id}>{s.label}, {s.width} × {s.height}</option>)}
          <option value="custom">Your own size</option>
        </select>
      </label>
      {size === "custom" && (
        <div className="custom-size">
          <label>Width <input type="number" name="width" min={MIN_SIDE} max={MAX_SIDE} defaultValue={1200} required /></label>
          <label>Height <input type="number" name="height" min={MIN_SIDE} max={MAX_SIDE} defaultValue={800} required /></label>
        </div>
      )}
    </>
  );
}

function sizeFrom(form: FormData): [number, number] {
  const preset = BOARD_SIZES.find((s) => s.id === form.get("size"));
  return preset ? [preset.width, preset.height] : [Number(form.get("width")), Number(form.get("height"))];
}

/** A name, and an empty page or one that's already pretty. */
export function NewBoardDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const created = useRef("");
  const name = useRef<HTMLInputElement>(null);
  const [start, setStart] = useState("blank");
  const [lib, setLib] = useState<Templates | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let current = true;
    import("@/lib/templates").then((found) => current && setLib(found), () => current && setFailed(true));
    // With a mouse and keyboard you can type straight away. On a phone the keyboard would hide the templates.
    if (matchMedia("(pointer: fine)").matches) name.current?.focus({ preventScroll: true });
    return () => { current = false; };
  }, []);
  const list = useMemo(() => lib?.templates() ?? [], [lib]);
  const chosen = list.find((t) => t.id === start);

  return (
    <FormDialog title="New board" submitLabel="Create" onClose={onClose}
      change={(l, form) => {
        if (start !== "blank" && !lib) throw new UserError("The templates aren’t here yet. Try again in a moment.");
        const next = start === "blank" ? createBoard(l, nameFrom(form), ...sizeFrom(form)) : lib!.createFromTemplate(l, start, nameFrom(form));
        created.current = next.boards[next.boards.length - 1].id;
        return next;
      }} onDone={() => router.push(`/boards/${created.current}`)}>
      <fieldset className="starts">
        <legend>Start with</legend>
        <div className="start-choices">
          <label className="start-choice">
            <input type="radio" name="start" value="blank" checked={start === "blank"} onChange={() => setStart("blank")} />
            <span className="start-page"><i className="start-blank" /></span>
            <span className="start-name">Blank</span>
          </label>
          {list.map((t) => (
            <label key={t.id} className="start-choice" title={t.about}>
              <input type="radio" name="start" value={t.id} checked={start === t.id} onChange={() => setStart(t.id)} />
              <span className="start-page" aria-hidden><LazyPreview board={lib!.templateBoard(t)} images={lib!.templateImages(t)} /></span>
              <span className="start-name">{t.name}</span>
            </label>
          ))}
          {!lib && !failed && Array.from({ length: 9 }, (_, i) => <span key={i} className="start-choice" aria-hidden><span className="start-page" data-waiting /><span className="start-name">&nbsp;</span></span>)}
        </div>
      </fieldset>
      <p role="status" className="start-about muted">{failed ? "The templates couldn’t load. Check your connection, or start with a blank board." : chosen ? `${chosen.about}. Every photo and word can be changed.` : "An empty page, all yours."}</p>
      <div className="name-and-size">
        <label>Name <input ref={name} name="name" autoComplete="off" maxLength={MAX_NAME_LENGTH} placeholder={chosen?.name} /></label>
        {start === "blank" && <SizeFields />}
      </div>
    </FormDialog>
  );
}
