"use client";

import {
  Bytes, collection, deleteDoc, doc, getDoc, getDocs, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc, Timestamp, where, writeBatch,
  type DocumentData, type QuerySnapshot,
} from "firebase/firestore";
import { changesSince, missingFrom, readItem, receive, type Incoming, type Item, type Known } from "./records.ts";
import { accountKey, load, parse, write } from "./repository.ts";
import { readRoom } from "./rooms.ts";
import { db, leaveRoom } from "./rooms-store.ts";
import { forgetMember } from "./members.ts";
import { stopAll } from "./share-store.ts";
import { currentSync, setSync, type Sync } from "./sync.ts";
import type { Library } from "./types.ts";
import { forgetPhoto, PREFIX, setPhotoSource, storedPhoto } from "./uploads.ts";
import { libraryChanged, onLibraryChange } from "./use-library.ts";
import { forgetVersions } from "./versions.ts";
import { emptyLibrary } from "./workspaces.ts";

/**
 * Keeps this browser's copy of someone's library and their account in step.
 * What still has to be sent is always worked out by comparing the two, so
 * closing a tab, losing the connection or logging out can't make it forget.
 * One tab does this at a time: whichever was looked at last.
 */

const DAY = 86_400_000;
/** Saving waits for a pause, but not for long. This keeps a busy evening within the free plan. */
const PAUSE = 3000, LONGEST_WAIT = 12_000;
/** Deletions are remembered this long. A device away for longer compares everything instead. */
const REMEMBER = 60 * DAY;
/** Clocks and commits don't line up perfectly, so each visit looks back a little further than it needs to. */
const OVERLAP = 60_000;
/** One Firestore document holds 1 MiB. */
const PIECE = 900_000;
const MAX_PHOTO = 950_000;

const recordsOf = (id: string) => collection(db(), "users", id, "records");
const filesOf = (id: string) => collection(db(), "users", id, "files");
const nameFor = (key: string) => encodeURIComponent(key);

/** What this browser knows about the account. */
type State = {
  known: Known;
  /** The time of the newest record seen, or 0 before the first visit. */
  seen: number;
  /** Your photos: 1 once it's in the account, 0 when it's only been seen here. */
  photos: Record<string, 0 | 1>;
  /** Photos nothing uses any more, and since when. They get a day, in case of Undo. */
  unused: Record<string, number>;
};
const stateKey = (id: string) => `vow:account:${id}`;
const BLANK: State = { known: {}, seen: 0, photos: {}, unused: {} };
function readState(id: string): State {
  try {
    return { ...BLANK, ...JSON.parse(localStorage.getItem(stateKey(id)) ?? "{}") };
  } catch {
    return { ...BLANK };
  }
}
const saveState = (id: string, state: State) => localStorage.setItem(stateKey(id), JSON.stringify(state));

function readLibrary(id: string): Library | null {
  const raw = load(localStorage, accountKey(id));
  return raw === null ? null : parse(raw);
}

async function squeeze(text: string): Promise<Uint8Array | null> {
  if (typeof CompressionStream === "undefined") return null;
  return new Uint8Array(await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer());
}
const unsqueeze = (bytes: Uint8Array) => new Response(new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream("gzip"))).text();

/** A record as documents. Small ones stay plain text. Big ones, such as a month full of drawing, are squeezed and cut into pieces. */
async function pack(item: Item): Promise<(string | Uint8Array)[]> {
  const text = JSON.stringify({ value: item.value, images: item.images });
  if (text.length < 60_000) return [text];
  const bytes = (await squeeze(text)) ?? new TextEncoder().encode(text);
  return Array.from({ length: Math.ceil(bytes.length / PIECE) }, (_, i) => bytes.slice(i * PIECE, (i + 1) * PIECE));
}
async function unpack(pieces: (string | Bytes)[]): Promise<unknown> {
  if (typeof pieces[0] === "string") return JSON.parse(pieces[0]);
  const parts = pieces.map((p) => (p as Bytes).toUint8Array()), all = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const part of parts) { all.set(part, at); at += part.length; }
  return JSON.parse(all[0] === 0x1f && all[1] === 0x8b ? await unsqueeze(all) : new TextDecoder().decode(all));
}

const MESSAGES: Record<string, string> = {
  "permission-denied": "Your account didn’t accept it. Log out and in again, and if that doesn’t help, tell us.",
  "resource-exhausted": "VOW has reached today’s free limit. It will try again by itself.",
  unavailable: "VOW can’t reach your account. It will try again by itself.",
  "failed-precondition": "Accounts aren’t fully set up yet.",
};
const cloudMessage = (error: unknown) => MESSAGES[(error as { code?: string } | null)?.code ?? ""] ?? "Something went wrong. It will try again by itself.";

/** Shares how it's going with your other open tabs, which aren't doing the saving. */
const channel = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel("vow:account");

class Keeper {
  private stopped = false;
  private stopWatching: (() => void) | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private firstChange = 0;
  private retry: ReturnType<typeof setTimeout> | undefined;
  private failures = 0;
  private sending: Promise<void> | null = null;
  private receiving: Promise<void> = Promise.resolve();
  private arrived = false;
  private readonly offs: (() => void)[] = [];
  constructor(readonly id: string) {}

  begin() {
    const online = () => { this.failures = 0; if (!this.arrived) this.watch(); this.soon(0); };
    const offline = () => this.show();
    const leaving = () => { if (document.visibilityState === "hidden") void this.send(); };
    addEventListener("online", online);
    addEventListener("offline", offline);
    document.addEventListener("visibilitychange", leaving);
    this.offs.push(
      () => removeEventListener("online", online), () => removeEventListener("offline", offline), () => document.removeEventListener("visibilitychange", leaving),
      onLibraryChange(() => this.soon()),
    );
    // Things kept here from last time can be used straight away.
    if (!readLibrary(this.id)) localStorage.removeItem(stateKey(this.id));
    this.watch();
  }

  stop() {
    this.stopped = true;
    this.stopWatching?.();
    clearTimeout(this.timer);
    clearTimeout(this.retry);
    this.offs.forEach((off) => off());
  }

  private tell(state: Sync["state"], problem = "") {
    if (this.stopped) return;
    setSync(state, problem);
    channel?.postMessage({ id: this.id, state, problem });
  }
  private waiting() {
    const library = readLibrary(this.id);
    if (!library) return false;
    const { put, gone } = changesSince(library, readState(this.id).known);
    return put.length + gone.length > 0;
  }
  /** Says how things stand. */
  show() {
    if (!navigator.onLine) return this.tell("offline", this.arrived || readLibrary(this.id) ? "" : "Connect to the internet to bring your things to this device.");
    if (!this.arrived) return this.tell("loading");
    this.tell(this.waiting() || this.photosWaiting ? "saving" : "saved");
  }
  private photosWaiting = false;

  private watch() {
    this.stopWatching?.();
    if (this.stopped) return;
    this.show();
    const { seen } = readState(this.id);
    // Away so long that deletions may have been forgotten: compare everything.
    const all = seen === 0 || Date.now() - seen > REMEMBER - DAY;
    let first = true;
    this.stopWatching = onSnapshot(
      query(recordsOf(this.id), where("at", ">", Timestamp.fromMillis(all ? 0 : seen - OVERLAP)), orderBy("at")), { includeMetadataChanges: true },
      (found) => {
        // Nothing counts until the account itself has answered, so an empty answer from memory never passes for an empty account.
        if (first && found.metadata.fromCache) return;
        const whole = first;
        first = false;
        this.receiving = this.receiving.then(() => this.take(found, whole, whole && all)).catch((error) => this.failed(error));
      },
      (error) => { this.arrived = false; this.failed(error); },
    );
  }

  private async take(found: QuerySnapshot, whole: boolean, all: boolean) {
    const docs = whole ? found.docs : found.docChanges().filter((c) => c.type !== "removed").map((c) => c.doc);
    const incoming: Incoming[] = [], old: string[] = [];
    let newest = 0;
    for (const d of docs) {
      if (d.metadata.hasPendingWrites) continue;
      const data = d.data(), at = (data.at as Timestamp | null)?.toMillis() ?? 0;
      newest = Math.max(newest, at);
      // Later pieces of a big record are read together with its first.
      if (data.piece) continue;
      const key = decodeURIComponent(d.id);
      if (data.gone) {
        incoming.push([key, null]);
        if (all && Date.now() - at > REMEMBER) old.push(d.id);
        continue;
      }
      const item = await this.open(d.id, key, data);
      if (item) incoming.push([key, item]);
    }
    if (this.stopped) return;
    // Read again after waiting, as a page may have changed something meanwhile. Nothing below waits.
    const state = readState(this.id), here = readLibrary(this.id);
    // The browser's storage was cleared while this was open. Part of a library must never pass for all of it.
    if (!here && !all) return this.again();
    if (all && here) incoming.push(...missingFrom(state.known, incoming));
    const before = here ?? { ...emptyLibrary(), workspaces: [], activeId: "" };
    const { library, known } = receive(before, here ? state.known : {}, incoming);
    if (library !== here) {
      const raw = load(localStorage, accountKey(this.id));
      if (raw !== null && !here) localStorage.setItem(`${accountKey(this.id)}:backup-${Date.now()}`, raw);
      localStorage.setItem(accountKey(this.id), write(library));
    }
    // The library first: if this stops halfway, the same records simply arrive again.
    saveState(this.id, { ...state, known, seen: Math.max(state.seen, newest, all && !newest ? Date.now() - OVERLAP : 0) });
    if (library !== here) libraryChanged();
    this.arrived = true;
    this.failures = 0;
    if (old.length) void this.forget(old.slice(0, 400));
    this.show();
    this.soon(whole ? 0 : undefined);
  }

  private async open(name: string, key: string, data: DocumentData): Promise<Item | null> {
    try {
      const pieces = [data.data];
      for (let i = 1; i < (data.pieces ?? 1); i++) {
        const next = (await getDoc(doc(recordsOf(this.id), `${name}~${i}`))).data();
        // Another device is saving it again right now, and that will arrive too.
        if (next?.mark !== data.mark) return null;
        pieces.push(next!.data);
      }
      return readItem(key, await unpack(pieces));
    } catch (error) {
      // A connection problem is worth another go. A damaged record is left alone, never deleted.
      if ((error as { code?: string } | null)?.code) throw error;
      return null;
    }
  }

  private async forget(names: string[]) {
    const batch = writeBatch(db());
    for (const name of names) batch.delete(doc(recordsOf(this.id), name));
    await batch.commit().catch(() => {});
  }

  private again() {
    localStorage.removeItem(stateKey(this.id));
    this.arrived = false;
    this.watch();
  }

  soon(wait = PAUSE) {
    if (this.stopped || !this.arrived) return;
    if (!readLibrary(this.id)) return this.again();
    this.show();
    this.firstChange ||= Date.now();
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.send(), Math.max(0, Math.min(wait, this.firstChange + LONGEST_WAIT - Date.now())));
  }

  /** Sends whatever the account doesn't have. Only one of these runs at a time, so an older version never lands on a newer one. */
  send(): Promise<void> {
    if (this.stopped || !this.arrived || !navigator.onLine) return Promise.resolve();
    clearTimeout(this.timer);
    this.firstChange = 0;
    if (this.sending) return this.sending.then(() => (this.waiting() ? this.send() : undefined));
    this.sending = this.sendAll().then(
      () => { this.failures = 0; this.show(); },
      (error) => this.failed(error),
    ).finally(() => { this.sending = null; });
    return this.sending;
  }

  private async sendAll() {
    const library = readLibrary(this.id);
    if (!library) return;
    const { put, gone } = changesSince(library, readState(this.id).known);
    type Write = { key: string; print: string | null; size: number; docs: [string, DocumentData | null][] };
    const writes: Write[] = [];
    for (const [key, item, print] of put) {
      const pieces = await pack(item), name = nameFor(key), mark = crypto.randomUUID().slice(0, 8), type = item.type;
      const docs = pieces.map((piece, i): [string, DocumentData] => [i ? `${name}~${i}` : name, {
        type, data: typeof piece === "string" ? piece : Bytes.fromUint8Array(piece), at: serverTimestamp(),
        ...(pieces.length > 1 && { mark, ...(i ? { piece: i } : { pieces: pieces.length }) }),
      }]);
      writes.push({ key, print, docs, size: pieces.reduce((n, p) => n + (typeof p === "string" ? p.length * 2 : p.length), 0) });
    }
    for (const key of gone) writes.push({ key, print: null, size: 0, docs: [[nameFor(key), { type: key.slice(0, key.indexOf(":")), gone: true, at: serverTimestamp() }]] });

    let group: Write[] = [], docs = 0, size = 0;
    const flush = async () => {
      if (!group.length || this.stopped) return;
      const some = group, batch = writeBatch(db());
      group = []; docs = 0; size = 0;
      for (const w of some) for (const [name, data] of w.docs) batch.set(doc(recordsOf(this.id), name), data!);
      await this.settled(batch.commit());
      const state = readState(this.id);
      for (const { key, print } of some) if (print === null) delete state.known[key]; else state.known[key] = print;
      saveState(this.id, state);
    };
    for (const w of writes) {
      if (docs + w.docs.length > 300 || size + w.size > 6_000_000) await flush();
      group.push(w); docs += w.docs.length; size += w.size;
    }
    await flush();
    await this.sendPhotos();
  }

  /** Firestore waits quietly when the connection drops, so say so after a while. */
  private async settled(work: Promise<void>) {
    const slow = setTimeout(() => this.tell("offline"), 10_000);
    await work.finally(() => clearTimeout(slow));
  }

  private async sendPhotos() {
    const library = readLibrary(this.id);
    if (!library) return;
    const state = readState(this.id), used = Object.keys(library.images).filter((id) => id.startsWith(PREFIX)), now = Date.now();
    for (const id of used) {
      delete state.unused[id];
      state.photos[id] ??= 0;
    }
    for (const id of Object.keys(state.photos)) if (!library.images[id]) state.unused[id] ??= now;
    saveState(this.id, state);
    const done = (id: string, change: (s: State) => void) => { const s = readState(this.id); change(s); saveState(this.id, s); };
    try {
      for (const id of used) {
        if (state.photos[id] || this.stopped) continue;
        const blob = await storedPhoto(id).catch(() => null);
        if (!blob) continue; // Another device has it, and sends it.
        this.photosWaiting = true;
        this.tell("saving");
        const small = await fitPhoto(blob);
        await this.settled(setDoc(doc(filesOf(this.id), id), { data: Bytes.fromUint8Array(new Uint8Array(await small.arrayBuffer())), kind: small.type, at: serverTimestamp() }));
        done(id, (s) => { s.photos[id] = 1; });
      }
    } finally {
      this.photosWaiting = false;
    }
    for (const [id, since] of Object.entries(state.unused)) {
      if (now - since < DAY || this.stopped) continue;
      await deleteDoc(doc(filesOf(this.id), id));
      done(id, (s) => { delete s.photos[id]; delete s.unused[id]; });
    }
  }

  private failed(error: unknown) {
    if (this.stopped) return;
    console.warn("Saving to the account failed:", (error as Error)?.message ?? error);
    this.tell(navigator.onLine ? "problem" : "offline", cloudMessage(error));
    clearTimeout(this.retry);
    if ((error as Error)?.name === "QuotaExceededError") return this.tell("problem", "This browser’s storage is full.");
    // 5 seconds, then longer each time, up to 5 minutes.
    this.retry = setTimeout(() => (this.arrived ? void this.send() : this.watch()), Math.min(300_000, 5000 * 2 ** this.failures++));
  }
}

/** Makes a photo fit in one document. See-through parts stay see-through. */
async function fitPhoto(blob: Blob): Promise<Blob> {
  if (blob.size <= MAX_PHOTO) return blob;
  const bitmap = await createImageBitmap(blob), canvas = document.createElement("canvas");
  for (let scale = 1; ; scale *= 0.82) {
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d")!;
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const as = (type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.82));
    let small = await as("image/webp");
    if (small?.type !== "image/webp") {
      // Safari can't make WebP. A JPEG is small, but only suits photos without see-through parts.
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
      let solid = true;
      for (let i = 3; i < pixels.length && solid; i += 4) solid = pixels[i] === 255;
      small = await as(solid ? "image/jpeg" : "image/png");
    }
    if (small && small.size <= MAX_PHOTO) return small;
  }
}

let keeper: Keeper | null = null;
let account: string | null = null;
let letGo: AbortController | null = null;

channel?.addEventListener("message", ({ data }) => {
  if (data?.id !== account) return;
  if (data.asking) return keeper?.show();
  if (keeper) return;
  setSync(data.state, data.problem);
});

/** Takes over the saving, or waits for its turn if another tab is being used. */
function take(id: string, now: boolean) {
  const run = () => new Promise<void>((release) => {
    if (account !== id) return release();
    keeper = new Keeper(id);
    keeper.begin();
    letGo!.signal.addEventListener("abort", () => release());
  });
  if (!navigator.locks) return void run();
  navigator.locks.request(`vow:account:${id}`, now ? { steal: true } : { signal: letGo!.signal }, run).catch((error) => {
    // Another tab took over. This one waits in case that one closes.
    if (error?.name !== "AbortError" || account !== id || letGo?.signal.aborted) return;
    keeper?.stop();
    keeper = null;
    take(id, false);
  });
}
const lookedAt = () => {
  if (document.visibilityState === "visible" && account && !keeper) take(account, true);
};

/** Null when nobody is logged in. */
export function start(id: string | null) {
  keeper?.stop();
  keeper = null;
  letGo?.abort();
  document.removeEventListener("visibilitychange", lookedAt);
  account = id;
  setPhotoSource(id ? (photo) => fetchPhoto(id, photo) : null);
  if (!id) return;
  letGo = new AbortController();
  document.addEventListener("visibilitychange", lookedAt);
  take(id, document.visibilityState === "visible");
  channel?.postMessage({ id, asking: true });
}

async function fetchPhoto(id: string, photo: string): Promise<Blob | null> {
  const data = (await getDoc(doc(filesOf(id), photo))).data();
  if (!data) return null;
  return new Blob([(data.data as Bytes).toUint8Array() as BlobPart], { type: String(data.kind) });
}

/** Sends the last changes before logging out. Anything that doesn't make it stays in this browser and goes next time. */
export async function finish(): Promise<void> {
  if (!keeper) return;
  await Promise.race([keeper.send(), new Promise((resolve) => setTimeout(resolve, 6000))]);
}
/** Tries again now, for a button. */
export function tryAgain() {
  if (currentSync().state === "problem" && account) start(account);
  else keeper?.soon(0);
}

/** Deletes everything someone keeps in VOW, online and in this browser. The account itself goes afterwards. */
export async function deleteEverything(id: string): Promise<void> {
  start(null);
  const rooms = await getDocs(query(collection(db(), "rooms"), where("memberIds", "array-contains", id)));
  for (const room of rooms.docs) await leaveRoom(readRoom(room.id, room.data()), id);
  await stopAll(id);
  await forgetMember(id);
  for (const list of [recordsOf(id), filesOf(id)]) {
    // A photo is close to a megabyte, so only a few are read at once.
    const size = list.id === "files" ? 10 : 300;
    for (;;) {
      const some = await getDocs(query(list, limit(size)));
      if (some.empty) break;
      const batch = writeBatch(db());
      some.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
  }
  const library = readLibrary(id);
  for (const key of Object.keys(localStorage)) if (key === stateKey(id) || key.startsWith(accountKey(id))) localStorage.removeItem(key);
  for (const board of library?.boards ?? []) await forgetVersions(board.id).catch(() => {});
  const others = Object.keys(localStorage).map((key) => localStorage.getItem(key) ?? "");
  for (const photo of Object.keys(library?.images ?? {})) {
    if (photo.startsWith(PREFIX) && !others.some((text) => text.includes(photo))) await forgetPhoto(photo).catch(() => {});
  }
}
