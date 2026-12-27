"use client";

import type Konva from "konva";
import { useCallback, useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { MessageSquareText } from "lucide-react";
import { littleHearts } from "@/components/cute";
import { count } from "@/lib/names";
import { firstName, type Room } from "@/lib/rooms";
import type { BoardElement } from "@/lib/types";
import { HeartShape, type useHearts } from "./hearts";
import type { Threads } from "./notes";
import "./marks.css";

type Hearts = ReturnType<typeof useHearts>;
const listNames = (room: Room, ids: string[], me: string) =>
  new Intl.ListFormat("en-GB").format([...ids].sort((a, b) => Number(b === me) - Number(a === me)).map((id) => (id === me ? "You" : firstName(room.names[id] ?? "Someone"))));

/**
 * The little hearts and notes on items' corners. They're ordinary buttons over
 * the board, so they never end up in the downloaded picture. Each time the
 * board is drawn they go where their item is, whoever is moving it.
 */
export function Marks({ layer, elements, hearts, threads, selected, room, me, onNotes }: {
  layer: RefObject<Konva.Layer | null>; elements: BoardElement[]; hearts: Hearts; threads: Threads; selected: string[]; room: Room; me: string; onNotes: (id: string) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const items = useRef(new Map<string, BoardElement>()), nodes = useRef(new Map<string, Konva.Node>());
  const notesOn = (id: string) => { const thread = threads.get(id); return thread && !thread.done ? thread.notes.length : 0; };
  const marked = elements.filter((e) => !e.hidden && (hearts.loved.has(e.id) || notesOn(e.id)));

  const place = useCallback(() => {
    const host = box.current;
    if (!host || !layer.current) return;
    const right = host.clientWidth;
    for (const mark of host.children as HTMLCollectionOf<HTMLElement>) {
      const id = mark.dataset.mark!, e = items.current.get(id);
      let node = nodes.current.get(id);
      if (!node?.getLayer()) { node = layer.current.findOne(`#${id}`); if (node) nodes.current.set(id, node); }
      if (!e || !node) { mark.style.visibility = "hidden"; continue; }
      // Whichever corner is at the top right now, however far the item is turned.
      const turn = node.getAbsoluteTransform();
      const corner = [[0, 0], [e.width, 0], [e.width, e.height], [0, e.height]].map(([x, y]) => turn.point({ x, y })).reduce((a, b) => (b.x - b.y > a.x - a.y + 1 ? b : a));
      let { x, y } = corner;
      // While selected it steps aside for the resize handles, and stays on the screen so the names can be read.
      if (mark.dataset.selected) { x = Math.max(6, Math.min(x + 12, right - mark.offsetWidth - 6)); y = Math.max(6, y - mark.offsetHeight - 8); }
      else { x -= mark.offsetWidth * 0.6; y -= mark.offsetHeight / 2; }
      mark.style.visibility = "visible";
      mark.style.transform = `translate(${x}px, ${y}px)`;
    }
  }, [layer]);

  useLayoutEffect(() => {
    items.current = new Map(marked.map((e) => [e.id, e]));
    place();
  });
  useEffect(() => {
    const drawing = layer.current;
    drawing?.on("draw.marks", place);
    place();
    return () => void drawing?.off("draw.marks");
  }, [layer, place]);

  // The same things are on the selected item's bar, where a keyboard and a screen reader can reach them.
  return (
    <div ref={box} className="marks" aria-hidden>
      {marked.map((e) => {
        const people = hearts.loved.get(e.id) ?? [], notes = notesOn(e.id), isSelected = selected.length === 1 && selected[0] === e.id;
        return (
          <span key={e.id} data-mark={e.id} data-selected={isSelected || undefined} className="mark">
            {people.length > 0 && (
              <button type="button" tabIndex={-1} className="mark-heart" data-mine={hearts.isMine(e.id) || undefined} title={`Loved by ${listNames(room, people, me)}`}
                onClick={(event) => { if (!hearts.isMine(e.id)) littleHearts(event.currentTarget); hearts.love(e.id); }}>
                <span key={people.length}><HeartShape /></span> {people.length}{isSelected && <em>{listNames(room, people, me)}</em>}
              </button>
            )}
            {notes > 0 && <button type="button" tabIndex={-1} className="mark-notes" title={count(notes, "comment")} onClick={() => onNotes(e.id)}><span key={notes}><MessageSquareText size={13} /></span> {notes}</button>}
          </span>
        );
      })}
    </div>
  );
}

/** Heart and notes for the selected item. */
export function ItemButtons({ id, hearts, threads, room, me, onNotes }: { id: string; hearts: Hearts; threads: Threads; room: Room; me: string; onNotes: (id: string) => void }) {
  const people = hearts.loved.get(id) ?? [], mine = hearts.isMine(id), thread = threads.get(id), notes = thread?.notes.length ?? 0;
  const loved = people.length ? `Loved by ${listNames(room, people, me)}` : "Love it";
  return (
    <>
      <button type="button" className="icon-button item-heart" aria-pressed={mine} aria-label={people.length ? `Heart. ${loved}` : "Heart"} title={loved}
        onClick={(event) => { if (!mine) littleHearts(event.currentTarget); hearts.love(id); }}><HeartShape size={18} />{people.length > 0 && <b aria-hidden>{people.length}</b>}</button>
      <button type="button" className="icon-button item-notes" aria-label={notes ? `Comments, ${notes}${thread?.done ? ", done" : ""}` : "Leave a comment"} title={notes ? "Comments" : "Leave a comment"} onClick={() => onNotes(id)}>
        <MessageSquareText size={18} aria-hidden />{notes > 0 && <b aria-hidden data-done={Boolean(thread?.done) || undefined}>{thread?.done ? "✓" : notes}</b>}</button>
    </>
  );
}
