"use client";

import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { BoardPreview } from "@/components/board-preview";
import { Dialog } from "@/components/dialog";
import { Notice } from "@/components/library-gate";
import { BOARD_SIZES } from "@/lib/boards";
import { createRoom, type Start } from "@/lib/rooms-store";
import { BLANK } from "@/lib/shared-board";
import type { Library } from "@/lib/types";
import { useLibrary } from "@/lib/use-library";
import { useTask } from "./use-task";

const SIZES = ["landscape", "square", "portrait"].map((id) => BOARD_SIZES.find((s) => s.id === id)!);

/** Hidden items stay private, so they aren't copied. */
function startFrom(choice: string, library: Library | null): Start {
  const board = library?.boards.find((b) => b.id === choice);
  if (!board || !library) {
    const size = SIZES.find((s) => s.id === choice) ?? SIZES[0];
    return { page: { ...BLANK, width: size.width, height: size.height }, elements: [], images: [] };
  }
  const elements = board.elements.filter((e) => !e.hidden);
  const used = new Set(elements.flatMap((e) => (e.type === "image" ? [e.imageId] : [])));
  return { page: { width: board.width, height: board.height, background: board.background }, elements, images: [...used].map((id) => library.images[id]).filter(Boolean) };
}

/** A name, a page to start with, and you're in. */
export function MakeRoom({ me, startWith, onClose }: { me: { id: string; name: string }; startWith: string | null; onClose: () => void }) {
  const router = useRouter();
  const { working, notice, run } = useTask();
  const snapshot = useLibrary();
  const library = snapshot.status === "ready" ? snapshot.library : null;
  const boards = library?.boards.toSorted((a, b) => (b.id === startWith ? 1 : a.id === startWith ? -1 : b.updatedAt.localeCompare(a.updatedAt))) ?? [];
  const first = boards.some((b) => b.id === startWith) ? startWith : SIZES[0].id;

  function make(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void run(async () => router.push(`/rooms/${await createRoom(me, String(form.get("name")), startFrom(String(form.get("start")), library))}`));
  }

  return (
    <Dialog title="Make a room" onClose={onClose}>
      <form onSubmit={make} className="make-room">
        <label htmlFor="room-name">Name, if you’d like one</label>
        <input id="room-name" name="name" autoFocus autoComplete="off" maxLength={60} placeholder="Our room" />
        <fieldset key={first}>
          <legend>Start with</legend>
          <div className="room-starts">
            {SIZES.map((s) => (
              <label key={s.id}>
                <input type="radio" name="start" value={s.id} defaultChecked={first === s.id} />
                <span className="start-look"><i style={{ aspectRatio: `${s.width} / ${s.height}`, height: s.width > s.height ? 44 : 66 }} /></span>
                <span>Empty, {s.label.toLowerCase()}</span>
              </label>
            ))}
            {boards.map((b) => (
              <label key={b.id}>
                <input type="radio" name="start" value={b.id} defaultChecked={first === b.id} />
                <span className="start-look"><BoardPreview board={b} images={library!.images} /></span>
                <span>{b.name}</span>
              </label>
            ))}
          </div>
        </fieldset>
        {boards.length > 0 && <p className="muted">Picking one of your boards puts a copy in the room, without its hidden items. Your own board stays private.</p>}
        <Notice notice={notice} />
        <div className="actions">
          <button type="button" onClick={onClose}>Cancel</button>
          <button type="submit" className="primary" disabled={working}>{working ? "Opening it…" : "Make room"}</button>
        </div>
      </form>
    </Dialog>
  );
}
