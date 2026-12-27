"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, Check, SendHorizontal, Trash2, X } from "lucide-react";
import { elementLabel } from "@/lib/element-label";
import { friendColor } from "@/lib/live";
import { count } from "@/lib/names";
import { cleanNote, MAX_NOTE, threadsOf, type Note, type Thread } from "@/lib/notes";
import { firstName, nameIn, roomMessage, type Room } from "@/lib/rooms";
import { deleteNote, finishNotes, sendNote, watchNotes } from "@/lib/rooms-store";
import type { BoardElement, ImageAsset } from "@/lib/types";
import { when } from "./chat";
import { ItemLook } from "./hearts";
import { useWatch } from "./use-watch";

/** Every note in the room, sorted by the item it's about. */
export function useNotes(room: Room) {
  const [notes, setNotes] = useState<Note[]>([]);
  useWatch(useCallback((onError) => watchNotes(room.id, setNotes, onError), [room.id]));
  return useMemo(() => threadsOf(notes), [notes]);
}
export type Threads = ReturnType<typeof useNotes>;

/** The notes on one item. */
export function ThreadPanel({ item, element, thread, room, me, images, onAll, onShow, onClose }: {
  item: string;
  /** Missing once someone has removed the item. */
  element: BoardElement | undefined;
  thread: Thread | undefined; room: Room; me: string; images: Record<string, ImageAsset>; onAll: () => void; onShow: () => void; onClose: () => void;
}) {
  const [text, setText] = useState(""), [problem, setProblem] = useState("");
  const list = useRef<HTMLOListElement>(null), box = useRef<HTMLTextAreaElement>(null), low = useRef(true);
  const notes = thread?.notes ?? [], done = thread?.done, signed = { id: me, name: room.names[me] ?? "" };
  useEffect(() => { if (matchMedia("(hover: hover)").matches) box.current?.focus(); }, [item]);
  useLayoutEffect(() => { if (low.current) list.current?.scrollTo(0, list.current.scrollHeight); }, [notes.length, item]);
  const attempt = (work: Promise<unknown>) => { setProblem(""); return work.catch((error) => setProblem(roomMessage(error))); };

  function submit(event?: FormEvent) {
    event?.preventDefault();
    const words = cleanNote(text);
    if (!words || !element) return;
    low.current = true;
    setText("");
    setProblem("");
    sendNote(room.id, signed, item, words).catch((error) => { setProblem(roomMessage(error)); setText((now) => now || words); });
    box.current?.focus();
  }
  function remove(note: Note) {
    void attempt(deleteNote(room.id, note.id));
    // Nothing is left to be done with.
    if (done && notes.length === 1) void attempt(finishNotes(room.id, signed, item, false));
    box.current?.focus();
  }

  return (
    <aside className="chat thread" aria-label="Comments on this item" onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Escape") onClose(); }}>
      <header>
        <button type="button" className="icon-button" aria-label="All comments" title="All comments" onClick={onAll}><ArrowLeft size={18} aria-hidden /></button>
        {element
          ? <button type="button" className="thread-item" title="Show it on the board" onClick={onShow}><ItemLook element={element} images={images} /><strong>{elementLabel(element, images)}</strong></button>
          : <span className="thread-item"><strong>Comments</strong></span>}
        {notes.length > 0 && !done && element && <button type="button" className="thread-done" onClick={() => void attempt(finishNotes(room.id, signed, item, true))}><Check size={15} aria-hidden /> Done</button>}
        <button type="button" className="icon-button" aria-label="Close comments" onClick={onClose}><X size={18} aria-hidden /></button>
      </header>
      <ol ref={list} role="log" aria-label="Comments" tabIndex={0} onScroll={(e) => { const l = e.currentTarget; low.current = l.scrollHeight - l.scrollTop - l.clientHeight < 60; }}>
        {notes.length === 0 && element && <li className="chat-empty"><strong>Got thoughts?</strong>Leave a little comment for the others.</li>}
        {notes.map((n) => (
          <li key={n.id} data-mine={n.by === me || undefined} data-sending={n.sending || undefined}>
            <p>{n.text}</p>
            <span className="note-who"><strong style={{ color: friendColor(room.memberIds, n.by) }}>{n.by === me ? "You" : nameIn(room, n.by, n.name)}</strong> {when(n.at)}
              {n.by === me && !n.sending && <button type="button" className="icon-button" aria-label="Delete this comment" title="Delete" onClick={() => remove(n)}><Trash2 size={14} aria-hidden /></button>}</span>
          </li>
        ))}
      </ol>
      {problem && <p role="alert" className="error">{problem}</p>}
      {!element && <p role="status" className="thread-gone">This item was removed from the board. If it’s put back, its comments come back too.</p>}
      {element && done && <p role="status" className="thread-gone">{done.by === me ? "You" : firstName(nameIn(room, done.by, done.name))} marked this as done. <button type="button" className="link-button" onClick={() => void attempt(finishNotes(room.id, signed, item, false))}>Open it again</button></p>}
      <form onSubmit={submit}>
        <textarea ref={box} rows={1} aria-label="Your comment" placeholder={done ? "Write to open it again" : "Leave a comment"} maxLength={MAX_NOTE} value={text} disabled={!element} onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(); } }} />
        <button type="submit" className="primary icon-button" aria-label="Send comment" disabled={!element || !text.trim()}><SendHorizontal size={18} aria-hidden /></button>
      </form>
    </aside>
  );
}

/** Every item that has notes: open ones first, finished ones tucked away underneath. */
export function NotesPanel({ threads, elements, images, room, onOpen, onClose }: {
  threads: Threads; elements: BoardElement[]; images: Record<string, ImageAsset>; room: Room; onOpen: (item: string) => void; onClose: () => void;
}) {
  const known = new Map(elements.map((e) => [e.id, e]));
  const all = [...threads.values()].filter((t) => known.has(t.item)).sort((a, b) => b.notes.at(-1)!.at - a.notes.at(-1)!.at);
  const open = all.filter((t) => !t.done), done = all.filter((t) => t.done);
  const row = (t: Thread) => {
    const element = known.get(t.item)!, last = t.notes.at(-1)!;
    return (
      <li key={t.item}>
        <button type="button" onClick={() => onOpen(t.item)}>
          <ItemLook element={element} images={images} />
          <span className="item-words"><strong>{firstName(nameIn(room, last.by, last.name))}</strong><span>{last.text}</span><span className="visually-hidden">on {elementLabel(element, images)}, {count(t.notes.length, "comment")}</span></span>
          <b data-notes aria-hidden>{t.notes.length}</b>
        </button>
      </li>
    );
  };
  return (
    <aside className="chat loved" aria-label="Comments" onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Escape") onClose(); }}>
      <header>
        <h2>Comments</h2>
        <button type="button" className="icon-button" aria-label="Close comments" autoFocus onClick={onClose}><X size={18} aria-hidden /></button>
      </header>
      {all.length === 0 && <p className="card-empty"><strong>Nothing here yet.</strong>Select anything on the board and leave a comment on it.</p>}
      {all.length > 0 && (
        <div className="item-lists">
          {open.length > 0 ? <ol className="item-rows">{open.map(row)}</ol> : <p className="card-empty"><strong>All done.</strong>Every comment is sorted.</p>}
          {done.length > 0 && <details><summary>Done ({done.length})</summary><ol className="item-rows">{done.map(row)}</ol></details>}
        </div>
      )}
    </aside>
  );
}
