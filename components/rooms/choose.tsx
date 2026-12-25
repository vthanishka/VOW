"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ElementPicture } from "@/components/board-preview";
import { Dialog } from "@/components/dialog";
import { Empty, LibraryGate, Notice } from "@/components/library-gate";
import { elementLabel } from "@/lib/element-label";
import { count } from "@/lib/names";
import { MAX_MEANING, MAX_PIECES, namesOf, othersIn, type Room } from "@/lib/rooms";
import { confirmSharing, type Choice } from "@/lib/rooms-store";
import type { Library } from "@/lib/types";
import { imagesOf } from "./piece";
import { useTask } from "./use-task";

type Props = { room: Room; me: string; startBoard: string | null };

/** Choosing what to show. Everything here stays in this browser until the last button is pressed. */
export function Choose(props: Props) {
  return <LibraryGate title="Room">{(library) => <Picker {...props} library={library} />}</LibraryGate>;
}

function Picker({ room, me, startBoard, library }: Props & { library: Library }) {
  const others = othersIn(room, me), who = namesOf(room, others);
  const boards = library.boards.filter((b) => b.elements.some((e) => !e.hidden));
  const [boardId, setBoardId] = useState(boards.some((b) => b.id === startBoard) ? startBoard : null);
  /** Item id to its meaning. */
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [confirming, setConfirming] = useState(false);
  const { working, notice, run } = useTask();
  const key = `vow:room-draft:${room.id}:${me}`;

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? "{}");
      if (Object.values(saved).every((v) => typeof v === "string")) setPicked(saved);
    } catch {
      // Starting over is fine.
    }
  }, [key]);
  function change(next: Record<string, string>) {
    setPicked(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // The draft still works until the page closes.
    }
  }

  const board = boards.find((b) => b.id === boardId) ?? boards[0];
  const choices: (Choice & { id: string })[] = library.boards.flatMap((b) => b.elements).filter((e) => Object.hasOwn(picked, e.id))
    .map((element) => ({ id: element.id, element, image: element.type === "image" ? library.images[element.imageId] ?? null : null, meaning: picked[element.id] }));
  const full = choices.length >= MAX_PIECES;

  function toggle(id: string) {
    const { [id]: meaning, ...rest } = picked;
    if (meaning === undefined) change({ ...picked, [id]: "" });
    else change(rest);
  }

  if (!board) return <Empty title="You need a board first">Rooms share pieces of your boards. <Link href="/boards">Make a board</Link>, then come back here.</Empty>;
  return (
    <section className="choose" aria-labelledby="choose-title">
      <h2 id="choose-title">Choose what to show</h2>
      <p>Pick up to {MAX_PIECES} pieces and say what each one means to you. Your choices stay in this browser until you confirm.</p>
      <label>From your board{" "}
        <select value={board.id} onChange={(e) => setBoardId(e.target.value)}>{boards.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select>
      </label>
      <ul className="choose-from">
        {board.elements.filter((e) => !e.hidden).map((e) => {
          const on = Object.hasOwn(picked, e.id);
          return (
            <li key={e.id}>
              <button type="button" aria-pressed={on} aria-label={elementLabel(e, library.images)} disabled={!on && full} onClick={() => toggle(e.id)}><ElementPicture element={e} images={library.images} /></button>
            </li>
          );
        })}
      </ul>
      {choices.length > 0 && (
        <>
          <h3>What do they mean to you?</h3>
          <ul className="meanings">
            {choices.map((c) => {
              const label = elementLabel(c.element, library.images);
              return (
                <li key={c.id}>
                  <span className="meaning-picture"><ElementPicture element={c.element} images={library.images} /></span>
                  <label>{label}
                    <textarea rows={2} maxLength={MAX_MEANING} placeholder="Why it matters, or nothing at all" value={c.meaning} onChange={(e) => change({ ...picked, [c.id]: e.target.value })} />
                  </label>
                  <button type="button" aria-label={`Take out ${label}`} onClick={() => toggle(c.id)}>Take out</button>
                </li>
              );
            })}
          </ul>
        </>
      )}
      <div className="choose-end">
        <button type="button" className="primary" disabled={!choices.length || !others.length} onClick={() => setConfirming(true)}>Review and confirm</button>
        <span className="muted">{!others.length ? "You can confirm once someone has joined." : choices.length ? `${count(choices.length, "piece")} chosen` : "Choose at least one piece."}</span>
      </div>
      {confirming && others.length > 0 && (
        <Dialog title={`Show these to ${who}?`} onClose={() => setConfirming(false)}>
          <ul className="confirm-list">
            {choices.map((c) => <li key={c.id}><ElementPicture element={c.element} images={imagesOf(c.element, c.image)} /><span>{c.meaning.trim() || <em>No words added</em>}</span></li>)}
          </ul>
          <p>{who} will see exactly these, with your words and your name. Copies go to VOW’s online database now, and {others.length > 1 ? "each person can open them only once they’ve" : `${who} can open them only once they’ve`} confirmed too.</p>
          <p>The rest of your board stays private. You can take these back later, but {others.length > 1 ? "people" : who} may remember what they saw.{others.length > 1 && " Anyone who joins later sees nothing unless you say so."}</p>
          <Notice notice={notice} />
          <div className="actions">
            <button type="button" onClick={() => setConfirming(false)}>Keep choosing</button>
            <button type="button" className="primary" disabled={working} onClick={() => void run(() => confirmSharing(room, me, choices))}>{working ? "Sending…" : "Yes, show these"}</button>
          </div>
        </Dialog>
      )}
    </section>
  );
}
