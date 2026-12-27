/** Short notes that friends leave on an item. People see them as "comments", because boards already have paper notes. Written in other people's browsers, so everything is checked first. */

export const MAX_NOTE = 300;
/** How many of the latest notes a room opens with. */
export const LATEST_NOTES = 500;
export type Note = {
  id: string;
  /** The item it's about. */
  item: string;
  by: string;
  /** The writer's name when they wrote it, so it still shows after they leave. */
  name: string;
  /** Empty for the marker that says a thread is done. */
  text: string;
  at: number;
  sending: boolean;
};
export type Thread = { item: string; notes: Note[]; /** Who tucked it away, unless someone has written since. */ done: { by: string; name: string } | null };

/** Each item has one place for its "done" marker. */
export const doneId = (item: string) => `done_${item}`;
export const cleanNote = (input: string) => input.replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, MAX_NOTE);

export function readNote(id: string, data: Record<string, unknown>, at: number, sending: boolean): Note | null {
  if (typeof data.item !== "string" || !data.item || typeof data.by !== "string") return null;
  const text = typeof data.text === "string" ? cleanNote(data.text) : "";
  if (!text && id !== doneId(data.item)) return null;
  return { id, item: data.item, by: data.by, name: (typeof data.name === "string" && data.name.slice(0, 40)) || "Someone", text, at, sending };
}

/** Sorts notes into one thread for each item. A new note opens a finished thread again. */
export function threadsOf(notes: Note[]): Map<string, Thread> {
  const threads = new Map<string, Thread>(), markers: Note[] = [];
  for (const note of [...notes].sort((a, b) => a.at - b.at)) {
    if (note.id === doneId(note.item)) { markers.push(note); continue; }
    const thread = threads.get(note.item);
    if (thread) thread.notes.push(note);
    else threads.set(note.item, { item: note.item, notes: [note], done: null });
  }
  for (const { item, by, name, at } of markers) {
    const thread = threads.get(item);
    if (thread && thread.notes.at(-1)!.at <= at) thread.done = { by, name };
  }
  return threads;
}
