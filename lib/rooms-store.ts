"use client";

import {
  arrayRemove, arrayUnion, collection, connectFirestoreEmulator, deleteDoc, deleteField, doc, getDoc, getDocs, getFirestore, onSnapshot,
  query, serverTimestamp, setDoc, Timestamp, updateDoc, where, writeBatch, type Firestore, type Query,
} from "firebase/firestore";
import { firebaseApp, usingEmulators } from "./firebase.ts";
import { UserError } from "./names.ts";
import {
  cleanRoomName, INVITE_DAYS, linkId, MAX_MEANING, MAX_PIECES, openTo, othersIn, pieceContent, readLink, readPiece, readRoom, readSheetItem, sheetWaitsFor,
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
/** Each person's pieces, and each pair's links, live in a place of their own, so firestore.rules can decide about the whole place at once. */
const piecesOf = (roomId: string, ownerId: string) => collection(db(), "rooms", roomId, "people", ownerId, "pieces");
const linksOf = (roomId: string, between: [string, string]) => collection(db(), "rooms", roomId, "pairs", linkId(...between), "links");
const sheetOf = (roomId: string) => collection(db(), "rooms", roomId, "sheet");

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
/** One person's pieces. Until you've said yes to each other, you can only ask for your own. */
export const watchPieces = (roomId: string, ownerId: string, onList: (list: Piece[]) => void, onError: (error: unknown) => void) =>
  watchList(piecesOf(roomId, ownerId), (id, data) => readPiece(id, ownerId, data), onList, onError);
export const watchLinks = (roomId: string, between: [string, string], onList: (list: Link[]) => void, onError: (error: unknown) => void) =>
  watchList(linksOf(roomId, between), (id, data) => readLink(id, between, data), onList, onError);
export const watchSheet = (roomId: string, onList: (list: SheetItem[]) => void, onError: (error: unknown) => void) =>
  watchList(sheetOf(roomId), readSheetItem, onList, onError);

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

/** Keeps up with the links that work now. One disappears as soon as someone uses it. */
export const watchInvites = (roomId: string, me: string, onList: (list: Invite[]) => void, onError: (error: unknown) => void) =>
  watchList(query(collection(db(), "invites"), where("fromId", "==", me), where("roomId", "==", roomId)),
    (token, data) => ({ token, expiresAt: (data.expiresAt as Timestamp).toDate() }),
    (list) => onList(list.filter((i) => i.expiresAt > new Date()).sort((a, b) => a.expiresAt.getTime() - b.expiresAt.getTime())), onError);
export const revokeInvite = (token: string) => send(deleteDoc(doc(db(), "invites", token)));
/** Makes one more link, for one more person. */
export async function createInvite(room: Room, me: Person): Promise<Invite> {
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
  await send(batch.commit().catch((error) => {
    // The rules don't say why. The room filling up or the link being used a moment ago are the likely reasons.
    throw refused(error) ? new UserError("This link can’t be used now. The room may be full, or someone else may have just used it. Ask for a new one.") : error;
  }));
}

export type Choice = { element: BoardElement; image: ImageAsset | null; meaning: string };

const refused = (error: unknown) => (error as { code?: string } | null)?.code === "permission-denied";
/** Says yes to exactly the people you were shown. If anyone has joined or left since, the rules refuse it. */
const yesTo = (room: Room, me: string) => ({ [`submitted.${me}`]: othersIn(room, me) });
const askAgain = (error: unknown) => {
  throw refused(error) ? new UserError("Someone has just joined or left. Check who’s here, then confirm again.") : error;
};
const mySheet = (roomId: string, me: string) => getDocs(query(sheetOf(roomId), where("authorId", "==", me)));

/** Sends copies of the chosen items and confirms, all in one step. Nothing is sent before this. */
export async function confirmSharing(room: Room, me: string, choices: Choice[]) {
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
    const [pieces, sheet] = await Promise.all([getDocs(piecesOf(room.id, me)), mySheet(room.id, me)]);
    const batch = writeBatch(db());
    for (const old of [...pieces.docs, ...sheet.docs]) batch.delete(old.ref);
    contents.forEach((content, i) => batch.set(doc(piecesOf(room.id, me)), {
      content, meaning: choices[i].meaning.trim().slice(0, MAX_MEANING), createdAt: serverTimestamp(),
    }));
    batch.update(roomRef(room.id), yesTo(room, me));
    await batch.commit().catch(askAgain);
  })());
}
/** Shows what you already chose to the people who joined after you confirmed. */
export const showEveryone = (room: Room, me: string) => send(updateDoc(roomRef(room.id), yesTo(room, me)).catch(askAgain));

/** Deletes your pieces, your part of the sheet, and the links between you and anyone else. */
async function takeOut(room: Room, me: string) {
  const open = openTo(room, me);
  const [pieces, sheet, everyItem, ...links] = await Promise.all([
    getDocs(piecesOf(room.id, me)), mySheet(room.id, me), open.length && !sheetWaitsFor(room, me).length ? getDocs(sheetOf(room.id)) : null,
    ...open.map((id) => getDocs(linksOf(room.id, [me, id]))),
  ]);
  const mine = new Set(pieces.docs.map((p) => p.id));
  const refs = [...pieces.docs, ...sheet.docs, ...links.flatMap((l) => l.docs), ...(everyItem?.docs.filter((i) => mine.has(i.data().pieceId)) ?? [])].map((d) => d.ref);
  const batch = writeBatch(db());
  for (const path of new Set(refs.map((r) => r.path))) batch.delete(doc(db(), path));
  return batch;
}
export async function takeBack(room: Room, me: string) {
  await send((async () => {
    const batch = await takeOut(room, me);
    batch.update(roomRef(room.id), { [`submitted.${me}`]: deleteField() });
    await batch.commit();
  })());
}
/** Everyone's yes, minus yours and minus you. If you're invited back, they're asked about you again. */
const without = (room: Room, me: string) => Object.fromEntries(
  othersIn(room, me).map((id) => [id, (room.submitted[id] ?? []).filter((to) => to !== me)] as const).filter(([, yes]) => yes.length));
/** The last person to leave closes the room for good. */
export async function leaveRoom(room: Room, me: string) {
  await send((async () => {
    for (const invite of (await myInvites(room.id, me)).docs) await deleteDoc(invite.ref);
    const batch = await takeOut(room, me);
    if (room.memberIds.length === 1) batch.delete(roomRef(room.id));
    else batch.update(roomRef(room.id), { memberIds: arrayRemove(me), [`names.${me}`]: deleteField(), submitted: without(room, me), leftName: room.names[me] ?? "" });
    await batch.commit();
  })());
}

export const changeMeaning = (roomId: string, me: string, pieceId: string, meaning: string) =>
  send(updateDoc(doc(piecesOf(roomId, me), pieceId), { meaning: meaning.trim().slice(0, MAX_MEANING) }));

/** Takes back one piece, with the links and copies on the sheet that used it. */
export async function unshare(roomId: string, me: string, pieceId: string, links: Link[], sheet: SheetItem[]) {
  const batch = writeBatch(db());
  batch.delete(doc(piecesOf(roomId, me), pieceId));
  for (const l of links) if (l.pieceIds.includes(pieceId)) batch.delete(doc(linksOf(roomId, l.between), l.id));
  for (const i of sheet) if (i.pieceId === pieceId) batch.delete(doc(sheetOf(roomId), i.id));
  await send(batch.commit());
}

type LinkWords = { id: string; between: [string, string]; kind: LinkKind; pieceIds: [string, string]; note: string };
/** Makes a link, or rewords one. Rewording asks the other person again. */
export const saveLink = (roomId: string, { id, between, kind, pieceIds, note }: LinkWords, me: string) =>
  send(setDoc(doc(linksOf(roomId, between), id), { kind, pieceIds, note: note.trim().slice(0, 300), answers: { [me]: true } }));
/** Says yes or no to a link or a suggestion. If you both answer at once, both answers are kept. */
export const answerLink = (roomId: string, { id, between, kind, pieceIds, note }: LinkWords, me: string, yes: boolean) =>
  send(setDoc(doc(linksOf(roomId, between), id), { kind, pieceIds, note, answers: { [me]: yes } }, { merge: true }));

export const addToSheet = (roomId: string, me: string, item: Omit<SheetItem, "id" | "authorId">) =>
  send(setDoc(doc(sheetOf(roomId)), { ...item, pieceId: item.pieceId ?? "", authorId: me }));
export const changeOnSheet = (roomId: string, itemId: string, change: Partial<Pick<SheetItem, "x" | "y" | "width" | "rotation" | "z" | "text">>) =>
  send(updateDoc(doc(sheetOf(roomId), itemId), change));
export const removeFromSheet = (roomId: string, itemId: string) => send(deleteDoc(doc(sheetOf(roomId), itemId)));
