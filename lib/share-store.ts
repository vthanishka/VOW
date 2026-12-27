"use client";

import { collection, deleteDoc, doc, getDoc, getDocs, limit, query, serverTimestamp, setDoc, Timestamp, where, writeBatch } from "firebase/firestore";
import { UserError } from "./names.ts";
import { db, send } from "./rooms-store.ts";
import { isToken, MOST, readShared, shareable, type Shared } from "./share.ts";
import type { Board, Library } from "./types.ts";
import { smallCopy } from "./uploads.ts";

/** Everything share links ask of the database. The rules let people open one link they know, never look through a list. */

export type Link = { token: string; boardId: string; title: string; at: number };
const sharesOf = () => collection(db(), "shares");
const photosOf = (token: string) => collection(db(), "shares", token, "photos");

export async function myLinks(me: string): Promise<Link[]> {
  const found = await send(getDocs(query(sharesOf(), where("owner", "==", me))));
  return found.docs.map((d) => ({ token: d.id, boardId: String(d.data().boardId), title: String(d.data().title), at: (d.data().at as Timestamp | null)?.toMillis() ?? Date.now() }));
}

/** Makes a link, or brings an existing one up to date. */
export async function shareBoard(me: { id: string; name: string }, board: Board, images: Library["images"], known?: string): Promise<Link> {
  const { data, uploads } = shareable(board, images);
  if (new Blob([data]).size > MOST) throw new UserError("This board has too much on it to share by link. Download it as a picture instead.");
  const token = known ?? [...crypto.getRandomValues(new Uint8Array(24))].map((n) => n.toString(16).padStart(2, "0")).join("");
  const there = new Set(known ? (await send(getDocs(photosOf(token)))).docs.map((d) => d.id) : []);
  const share = { owner: me.id, by: me.name.slice(0, 40), boardId: board.id, title: board.name, data, at: serverTimestamp() };
  // A photo belongs to its link, so the link comes first. Until the photos are in, their places show a soft colour.
  if (!known) await send(setDoc(doc(sharesOf(), token), share));
  for (const image of uploads) {
    if (!there.delete(image.id)) await send(setDoc(doc(photosOf(token), image.id), { data: await smallCopy(image.fullUrl) }));
  }
  if (known) await send(setDoc(doc(sharesOf(), token), share));
  // Photos that left the board leave the link too.
  for (const id of there) await send(deleteDoc(doc(photosOf(token), id)));
  return { token, boardId: board.id, title: board.name, at: Date.now() };
}

export async function stopSharing(token: string): Promise<void> {
  for (;;) {
    const some = await send(getDocs(query(photosOf(token), limit(20))));
    if (some.empty) break;
    const batch = writeBatch(db());
    some.docs.forEach((d) => batch.delete(d.ref));
    await send(batch.commit());
  }
  await send(deleteDoc(doc(sharesOf(), token)));
}
export async function stopAll(me: string, boardId?: string) {
  for (const link of await myLinks(me)) if (!boardId || link.boardId === boardId) await stopSharing(link.token);
}

/** Null when the link was switched off or never existed. */
export async function openShared(token: string): Promise<Shared | null> {
  if (!isToken(token)) return null;
  const share = await send(getDoc(doc(sharesOf(), token)));
  if (!share.exists()) return null;
  const photos = String(share.data().data).includes('"provider":"upload"') ? (await send(getDocs(photosOf(token)))).docs : [];
  return readShared(share.data(), new Map(photos.map((d) => [d.id, String(d.data().data)])));
}
