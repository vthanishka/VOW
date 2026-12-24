"use client";

import {
  arrayRemove, arrayUnion, collection, connectFirestoreEmulator, deleteDoc, deleteField, doc, getDoc, getDocs, getFirestore, onSnapshot,
  query, serverTimestamp, setDoc, Timestamp, updateDoc, where, writeBatch, type Firestore, type Query,
} from "firebase/firestore";
import { firebaseApp, usingEmulators } from "./firebase.ts";
import { UserError } from "./names.ts";
import {
  cleanRoomName, INVITE_DAYS, MAX_MEANING, MAX_PIECES, pieceContent, readLink, readPiece, readRoom, readSheetItem,
  type Link, type LinkKind, type Piece, type Room, type SheetItem,
} from "./rooms.ts";
import type { BoardElement, ImageAsset } from "./types.ts";
import { smallCopy } from "./uploads.ts";

/** Everything Rooms ask of the database. Only the Rooms pages load this. */

type Person = { id: string; name: string };

let database: Firestore | undefined;
function db(): Firestore {
  if (!database) {
    database = getFirestore(firebaseApp());
    if (usingEmulators) connectFirestoreEmulator(database, "127.0.0.1", 8085);
  }
  return database;
}
const roomRef = (roomId: string) => doc(db(), "rooms", roomId);
const part = (roomId: string, name: "pieces" | "links" | "sheet") => collection(db(), "rooms", roomId, name);

/** Without a connection, Firestore waits forever instead of failing. This says so after a while. */
async function send<T>(work: Promise<T>): Promise<T> {
  if (!navigator.onLine) throw new UserError("You’re offline. Connect to the internet and try again.");
  let timer: ReturnType<typeof setTimeout> | undefined;
  const slow = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new UserError("This is taking a while. It will finish when your connection is back.")), 15_000);
  });
  return Promise.race([work, slow]).finally(() => clearTimeout(timer));
}

export function watchRooms(me: string, onRooms: (rooms: Room[]) => void, onError: (error: unknown) => void) {
  return onSnapshot(query(collection(db(), "rooms"), where("memberIds", "array-contains", me)), { includeMetadataChanges: true }, (found) => {
    // An empty answer from this browser's memory only means we haven't heard back yet.
    if (found.empty && found.metadata.fromCache) return;
    onRooms(found.docs.map((d) => readRoom(d.id, d.data())).sort((a, b) => a.name.localeCompare(b.name)));
  }, onError);
}

export const watchRoom = (roomId: string, onRoom: (room: Room) => void, onError: (error: unknown) => void) =>
  onSnapshot(roomRef(roomId), { includeMetadataChanges: true }, (found) => {
    // Wait until the database has really accepted a change before acting on it.
    if (found.metadata.hasPendingWrites) return;
    if (found.exists()) onRoom(readRoom(roomId, found.data()));
    else if (!found.metadata.fromCache) onError({ code: "permission-denied" });
    else onError({ code: "unavailable" });
  }, onError);

function watchList<T>(from: Query, read: (id: string, data: Record<string, unknown>) => T | null, onList: (list: T[]) => void, onError: (error: unknown) => void) {
  return onSnapshot(from, (found) => onList(found.docs.map((d) => read(d.id, d.data())).filter((x): x is T & {} => x !== null)), onError);
}
/** Only what you've shared yourself. This is all you can ask for before the reveal. */
export const watchMyPieces = (roomId: string, me: string, onList: (list: Piece[]) => void, onError: (error: unknown) => void) =>
  watchList(query(part(roomId, "pieces"), where("ownerId", "==", me)), readPiece, onList, onError);
export const watchPieces = (roomId: string, onList: (list: Piece[]) => void, onError: (error: unknown) => void) =>
  watchList(part(roomId, "pieces"), readPiece, onList, onError);
export const watchLinks = (roomId: string, onList: (list: Link[]) => void, onError: (error: unknown) => void) =>
  watchList(part(roomId, "links"), readLink, onList, onError);
export const watchSheet = (roomId: string, onList: (list: SheetItem[]) => void, onError: (error: unknown) => void) =>
  watchList(part(roomId, "sheet"), readSheetItem, onList, onError);

export async function createRoom(me: Person, name: string): Promise<string> {
  const created = doc(collection(db(), "rooms"));
  await send(setDoc(created, {
    name: cleanRoomName(name), memberIds: [me.id], names: { [me.id]: me.name }, submitted: {}, leftName: "", createdAt: serverTimestamp(),
  }));
  return created.id;
}
export const renameRoom = (roomId: string, name: string) => send(updateDoc(roomRef(roomId), { name: cleanRoomName(name) }));

export type Invite = { token: string; expiresAt: Date };
export type Invitation = { token: string; roomId: string; roomName: string; fromId: string; fromName: string };

const myInvites = (roomId: string, me: string) => getDocs(query(collection(db(), "invites"), where("fromId", "==", me), where("roomId", "==", roomId)));

/** The link that works now, if there is one. */
export async function currentInvite(roomId: string, me: string): Promise<Invite | null> {
  const found = (await send(myInvites(roomId, me))).docs.map((d) => ({ token: d.id, expiresAt: (d.data().expiresAt as Timestamp).toDate() }));
  return found.find((i) => i.expiresAt > new Date()) ?? null;
}
export async function revokeInvites(roomId: string, me: string) {
  await send((async () => { for (const old of (await myInvites(roomId, me)).docs) await deleteDoc(old.ref); })());
}
/** Makes a new link. Any earlier one stops working. */
export async function createInvite(room: Room, me: Person): Promise<Invite> {
  await revokeInvites(room.id, me.id);
  const token = [...crypto.getRandomValues(new Uint8Array(24))].map((n) => n.toString(16).padStart(2, "0")).join("");
  const expiresAt = new Date(Date.now() + INVITE_DAYS * 86_400_000);
  await send(setDoc(doc(db(), "invites", token), { roomId: room.id, roomName: room.name, fromId: me.id, fromName: me.name, expiresAt: Timestamp.fromDate(expiresAt) }));
  return { token, expiresAt };
}

/** Null when the link was used, cancelled, or is too old. */
export async function openInvitation(token: string): Promise<Invitation | null> {
  if (!/^[0-9a-f]{48}$/.test(token)) return null;
  const data = (await send(getDoc(doc(db(), "invites", token)))).data();
  if (!data || (data.expiresAt as Timestamp).toDate() < new Date()) return null;
  return { token, roomId: data.roomId, roomName: data.roomName, fromId: data.fromId, fromName: data.fromName };
}
export async function joinRoom(invitation: Invitation, me: Person) {
  const batch = writeBatch(db());
  batch.update(roomRef(invitation.roomId), { memberIds: arrayUnion(me.id), [`names.${me.id}`]: me.name, joinedWith: invitation.token, leftName: "" });
  batch.delete(doc(db(), "invites", invitation.token));
  await send(batch.commit());
}

export type Choice = { element: BoardElement; image: ImageAsset | null; meaning: string };

const own = (roomId: string, name: "pieces" | "sheet", me: string) =>
  getDocs(query(part(roomId, name), where(name === "pieces" ? "ownerId" : "authorId", "==", me)));

/** Sends copies of the chosen items and confirms, all in one step. Nothing is sent before this. */
export async function confirmSharing(roomId: string, me: string, choices: Choice[]) {
  if (!choices.length) throw new UserError("Choose at least one thing to share.");
  if (choices.length > MAX_PIECES) throw new UserError(`Choose ${MAX_PIECES} things or fewer.`);
  const contents = await Promise.all(choices.map(async ({ element, image }) => {
    if (image?.provider !== "upload") return pieceContent(element, image);
    const copy = await smallCopy(image.fullUrl);
    // Its file name could say something private, so it isn't sent.
    return pieceContent(element, { ...image, title: "", thumbUrl: copy, fullUrl: copy });
  }));
  await send((async () => {
    // Clears anything left from sharing with someone who has since gone.
    const [pieces, sheet] = await Promise.all([own(roomId, "pieces", me), own(roomId, "sheet", me)]);
    const batch = writeBatch(db());
    for (const old of [...pieces.docs, ...sheet.docs]) batch.delete(old.ref);
    contents.forEach((content, i) => batch.set(doc(part(roomId, "pieces")), {
      ownerId: me, content, meaning: choices[i].meaning.trim().slice(0, MAX_MEANING), createdAt: serverTimestamp(),
    }));
    batch.update(roomRef(roomId), { [`submitted.${me}`]: true });
    await batch.commit();
  })());
}

/** Deletes your pieces, your part of the sheet, and every link, which all touched your pieces. */
async function takeOut(roomId: string, me: string, revealed: boolean) {
  const [pieces, sheet, everyLink, everyItem] = await Promise.all([
    own(roomId, "pieces", me), own(roomId, "sheet", me), revealed ? getDocs(part(roomId, "links")) : null, revealed ? getDocs(part(roomId, "sheet")) : null,
  ]);
  const mine = new Set(pieces.docs.map((p) => p.id));
  const refs = [...pieces.docs, ...sheet.docs, ...(everyLink?.docs ?? []), ...(everyItem?.docs.filter((i) => mine.has(i.data().pieceId)) ?? [])].map((d) => d.ref);
  const batch = writeBatch(db());
  for (const path of new Set(refs.map((r) => r.path))) batch.delete(doc(db(), path));
  return batch;
}
export async function takeBack(room: Room, me: string, revealed: boolean) {
  await send((async () => {
    const batch = await takeOut(room.id, me, revealed);
    batch.update(roomRef(room.id), { [`submitted.${me}`]: deleteField() });
    await batch.commit();
  })());
}
/** The last person to leave closes the room for good. */
export async function leaveRoom(room: Room, me: string, revealed: boolean) {
  await send((async () => {
    for (const invite of (await myInvites(room.id, me)).docs) await deleteDoc(invite.ref);
    const batch = await takeOut(room.id, me, revealed);
    if (room.memberIds.length === 1) batch.delete(roomRef(room.id));
    else batch.update(roomRef(room.id), { memberIds: arrayRemove(me), [`names.${me}`]: deleteField(), submitted: {}, leftName: room.names[me] ?? "" });
    await batch.commit();
  })());
}

export const changeMeaning = (roomId: string, pieceId: string, meaning: string) =>
  send(updateDoc(doc(part(roomId, "pieces"), pieceId), { meaning: meaning.trim().slice(0, MAX_MEANING) }));

/** Takes back one piece, with the links and copies on the sheet that used it. */
export async function unshare(roomId: string, pieceId: string, links: Link[], sheet: SheetItem[]) {
  const batch = writeBatch(db());
  batch.delete(doc(part(roomId, "pieces"), pieceId));
  for (const l of links) if (l.pieceIds.includes(pieceId)) batch.delete(doc(part(roomId, "links"), l.id));
  for (const i of sheet) if (i.pieceId === pieceId) batch.delete(doc(part(roomId, "sheet"), i.id));
  await send(batch.commit());
}

type LinkWords = { id: string; kind: LinkKind; pieceIds: [string, string]; note: string };
/** Makes a link, or rewords one. Rewording asks the other person again. */
export const saveLink = (roomId: string, { id, kind, pieceIds, note }: LinkWords, me: string) =>
  send(setDoc(doc(part(roomId, "links"), id), { kind, pieceIds, note: note.trim().slice(0, 300), answers: { [me]: true } }));
/** Says yes or no to a link or a suggestion. If you both answer at once, both answers are kept. */
export const answerLink = (roomId: string, { id, kind, pieceIds, note }: LinkWords, me: string, yes: boolean) =>
  send(setDoc(doc(part(roomId, "links"), id), { kind, pieceIds, note, answers: { [me]: yes } }, { merge: true }));

export const addToSheet = (roomId: string, me: string, item: Omit<SheetItem, "id" | "authorId">) =>
  send(setDoc(doc(part(roomId, "sheet")), { ...item, pieceId: item.pieceId ?? "", authorId: me }));
export const changeOnSheet = (roomId: string, itemId: string, change: Partial<Pick<SheetItem, "x" | "y" | "width" | "rotation" | "z" | "text">>) =>
  send(updateDoc(doc(part(roomId, "sheet"), itemId), change));
export const removeFromSheet = (roomId: string, itemId: string) => send(deleteDoc(doc(part(roomId, "sheet"), itemId)));
