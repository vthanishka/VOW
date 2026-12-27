"use client";

import {
  addDoc, arrayRemove, arrayUnion, collection, connectFirestoreEmulator, deleteDoc, deleteField, doc, getDoc, getDocs, getFirestore, limitToLast, onSnapshot, orderBy,
  query, serverTimestamp, setDoc, Timestamp, updateDoc, where, writeBatch, type CollectionReference, type DocumentReference, type Firestore, type Query,
} from "firebase/firestore";
import { LATEST, readMessage, type Message, type ReactionName } from "./chat.ts";
import { firebaseApp, usingEmulators } from "./firebase.ts";
import { oldHearts, readHearts, type Hearts } from "./hearts.ts";
import { UserError } from "./names.ts";
import { doneId, LATEST_NOTES, readNote, type Note } from "./notes.ts";
import { cleanRoomName, INVITE_DAYS, linkId, openTo, othersIn, readRoom, type Room } from "./rooms.ts";
import { BLANK, LIVE, PAGE, readEntry, readImage, type Change, type Page } from "./shared-board.ts";
import type { Board, ImageAsset } from "./types.ts";
import { saveUpload, smallCopy } from "./uploads.ts";

/** Everything Rooms ask of the database. Only the Rooms pages and lib/cloud.ts load this. */

type Person = { id: string; name: string };

let database: Firestore | undefined;
export function db(): Firestore {
  if (!database) {
    database = getFirestore(firebaseApp());
    if (usingEmulators) connectFirestoreEmulator(database, "127.0.0.1", 8085);
  }
  return database;
}
const roomRef = (roomId: string) => doc(db(), "rooms", roomId);
/** The live board: one document for each item, so two people can change different things at the same moment. */
const boardOf = (roomId: string) => collection(db(), "rooms", roomId, "board");
/** Each picture is saved once, apart from the items that show it, so moving one stays quick. */
const photosOf = (roomId: string) => collection(db(), "rooms", roomId, "photos");
const chatOf = (roomId: string) => collection(db(), "rooms", roomId, "chat");
/** One document for each person, listing the items they love. */
const heartsOf = (roomId: string) => collection(db(), "rooms", roomId, "hearts");
const notesOf = (roomId: string) => collection(db(), "rooms", roomId, "notes");
/** From before the live board. Only used to tidy up. */
const piecesOf = (roomId: string, ownerId: string) => collection(db(), "rooms", roomId, "people", ownerId, "pieces");
const linksOf = (roomId: string, between: [string, string]) => collection(db(), "rooms", roomId, "pairs", linkId(...between), "links");
const sheetOf = (roomId: string) => collection(db(), "rooms", roomId, "sheet");

/** Without a connection, Firestore waits forever instead of failing. This says so after a while. */
export async function send<T>(work: Promise<T>): Promise<T> {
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

/** Everything on the board, and then each change as it happens. "live" is true once the database itself has answered. */
export function watchBoard(roomId: string, me: string, onChanges: (changes: Change[], live: boolean, by: string | null, own: Set<string>) => void, onError: (error: unknown) => void) {
  return onSnapshot(boardOf(roomId), { includeMetadataChanges: true }, (found) => {
    let by: string | null = null;
    const own = new Set<string>();
    const changes = found.docChanges().filter((c) => c.doc.id !== LIVE).map((c): Change => {
      if (c.doc.data().by === me && c.type !== "removed") own.add(c.doc.id);
      if (!c.doc.metadata.hasPendingWrites && c.type !== "removed") by = String(c.doc.data().by);
      return [c.doc.id, c.type === "removed" ? null : readEntry(c.doc.id, c.doc.data())];
    });
    onChanges(changes, !found.metadata.fromCache, by, own);
  }, onError);
}
export const watchPhotos = (roomId: string, onList: (list: ImageAsset[]) => void, onError: (error: unknown) => void) =>
  watchList(photosOf(roomId), (_, data) => readImage(data), onList, onError);

/** Sends a few changes in one step. It waits by itself while you're offline. */
export function sendChanges(roomId: string, me: string, changes: Change[]): Promise<void> {
  const batch = writeBatch(db());
  for (const [id, entry] of changes) {
    const at = doc(boardOf(roomId), id);
    if (entry) batch.set(at, { content: JSON.stringify(entry.item), z: entry.z, by: me });
    else batch.delete(at);
  }
  return batch.commit();
}

/** The secret name of a room's live channel, made the first time two people meet. It's kept with the board, which only members can read. */
export async function liveChannel(roomId: string, me: string): Promise<string> {
  const at = doc(boardOf(roomId), LIVE);
  const read = async () => { try { const name = JSON.parse(String((await getDoc(at)).data()?.content)).channel; return typeof name === "string" && /^[0-9a-f]{48}$/.test(name) ? name : null; } catch { return null; } };
  const known = await read();
  if (known) return known;
  // If two people make one at the same moment, everyone ends up on whichever was saved last.
  await setDoc(at, { content: JSON.stringify({ channel: secret() }), z: 0, by: me });
  await new Promise((resolve) => setTimeout(resolve, 600));
  return (await read()) ?? secret();
}
const secret = () => [...crypto.getRandomValues(new Uint8Array(24))].map((n) => n.toString(16).padStart(2, "0")).join("");

/** The latest of something people write, oldest first, and then each new one as it's sent. */
const watchLatest = <T,>(from: CollectionReference, most: number, read: (id: string, data: Record<string, unknown>, at: number, sending: boolean) => T | null, onList: (list: T[]) => void, onError: (error: unknown) => void) =>
  onSnapshot(query(from, orderBy("at"), limitToLast(most)), { includeMetadataChanges: true }, (found) => {
    if (found.empty && found.metadata.fromCache) return;
    onList(found.docs.map((d) => {
      const data = d.data({ serverTimestamps: "estimate" });
      return read(d.id, data, (data.at as Timestamp | null)?.toMillis() ?? Date.now(), d.metadata.hasPendingWrites);
    }).filter((x): x is T & {} => x !== null));
  }, onError);
export const watchChat = (roomId: string, onList: (list: Message[]) => void, onError: (error: unknown) => void) => watchLatest(chatOf(roomId), LATEST, readMessage, onList, onError);
export const sendMessage = (roomId: string, me: Person, text: string, re: string | null = null) =>
  addDoc(chatOf(roomId), { text, by: me.id, name: me.name.slice(0, 40), at: serverTimestamp(), ...(re && { re }) });
/** One older message, for a reply to something no longer in the list. Null when it was deleted. */
export async function readOldMessage(roomId: string, messageId: string): Promise<Message | null> {
  const data = (await getDoc(doc(chatOf(roomId), messageId))).data();
  return data ? readMessage(messageId, data, (data.at as Timestamp).toMillis(), false) : null;
}
export const react = (roomId: string, me: string, messageId: string, name: ReactionName, on: boolean) =>
  updateDoc(doc(chatOf(roomId), messageId), { [`reactions.${me}`]: on ? arrayUnion(name) : arrayRemove(name) });
export const deleteMessage = (roomId: string, messageId: string) => deleteDoc(doc(chatOf(roomId), messageId));

export const watchHearts = (roomId: string, onHearts: (hearts: Hearts) => void, onError: (error: unknown) => void) =>
  onSnapshot(heartsOf(roomId), (found) => onHearts(new Map(found.docs.map((d) => [d.id, readHearts(d.data())]))), onError);
/** Adds or takes back your heart. Two tabs of yours can do this at once without undoing each other. */
export function setHeart(roomId: string, me: string, itemId: string, on: boolean, mine: string[], itemIds: ReadonlySet<string>): Promise<void> {
  const at = doc(heartsOf(roomId), me), batch = writeBatch(db()), old = on ? oldHearts(mine, itemIds) : [];
  if (old.length) batch.set(at, { items: arrayRemove(...old) }, { merge: true });
  batch.set(at, { items: on ? arrayUnion(itemId) : arrayRemove(itemId) }, { merge: true });
  return batch.commit();
}

export const watchNotes = (roomId: string, onList: (list: Note[]) => void, onError: (error: unknown) => void) => watchLatest(notesOf(roomId), LATEST_NOTES, readNote, onList, onError);
/** Notes carry the name you have in this room. */
export const sendNote = (roomId: string, me: Person, item: string, text: string) => addDoc(notesOf(roomId), { item, text, by: me.id, name: me.name, at: serverTimestamp() });
export const deleteNote = (roomId: string, noteId: string) => deleteDoc(doc(notesOf(roomId), noteId));
/** Tucks an item's notes away, or takes them out again. */
export const finishNotes = (roomId: string, me: Person, item: string, done: boolean) =>
  done ? setDoc(doc(notesOf(roomId), doneId(item)), { item, by: me.id, name: me.name, at: serverTimestamp() }) : deleteNote(roomId, doneId(item));

/** What friends get of a picture. Your own photo goes as a small copy without its file name, which could say something private. */
async function forFriends(image: ImageAsset): Promise<ImageAsset> {
  if (image.provider !== "upload") return image;
  const copy = await smallCopy(image.fullUrl);
  return { ...image, provider: "room", title: "", thumbUrl: copy, fullUrl: copy };
}
const putPhoto = (roomId: string, me: string, image: ImageAsset) =>
  setDoc(doc(photosOf(roomId), encodeURIComponent(image.id)), { content: JSON.stringify(image), z: 0, by: me });
export const sendPhoto = async (roomId: string, me: string, image: ImageAsset) => putPhoto(roomId, me, await forFriends(image));

/** A room's board as it is now, for a small picture of it. */
export async function readBoard(roomId: string): Promise<{ page: Page; elements: Board["elements"]; images: Record<string, ImageAsset> }> {
  const [items, photos] = await Promise.all([getDocs(boardOf(roomId)), getDocs(photosOf(roomId))]);
  const found = items.docs.map((d) => [d.id, readEntry(d.id, d.data())] as const).filter((e): e is [string, NonNullable<(typeof e)[1]>] => e[1] !== null);
  return {
    page: (found.find(([id]) => id === PAGE)?.[1].item as Page | undefined) ?? BLANK,
    elements: found.filter(([id]) => id !== PAGE).sort((a, b) => a[1].z - b[1].z || (a[0] < b[0] ? -1 : 1)).map(([, e]) => e.item as Board["elements"][number]),
    images: Object.fromEntries(photos.docs.map((d) => readImage(d.data())).filter((i) => i !== null).map((i) => [i.id, i])),
  };
}

/** Pictures from a room, ready to keep in this browser: small copies of friends' photos become photos of your own. */
export async function keepPhotos(images: ImageAsset[]): Promise<Record<string, ImageAsset>> {
  return Object.fromEntries(await Promise.all(images.map(async (image) => {
    if (!image.fullUrl.startsWith("data:")) return [image.id, image] as const;
    const blob = await (await fetch(image.fullUrl)).blob();
    return [image.id, await saveUpload(new File([blob], "From a room", { type: blob.type }))] as const;
  })));
}

/** How a new room's board starts: an empty page, or a copy of one of your boards. */
export type Start = { page: Page; elements: Board["elements"]; images: ImageAsset[] };
export async function createRoom(me: Person, name: string, start: Start): Promise<string> {
  const room = { name: cleanRoomName(name), memberIds: [me.id], names: { [me.id]: me.name }, submitted: {}, leftName: "", createdAt: serverTimestamp() };
  // Prepared first, so a missing photo is found before the room exists.
  const images = await Promise.all(start.images.map(forFriends));
  const created = doc(collection(db(), "rooms"));
  await send(setDoc(created, room));
  // Names given in Layers stay on your own board.
  const changes: Change[] = [[PAGE, { item: start.page, z: 0 }], ...start.elements.map(({ name: _, cameTrue: __, ...item }, i): Change => [item.id, { item, z: i + 1 }])];
  await send(Promise.all([
    ...images.map((image) => putPhoto(created.id, me.id, image)),
    ...chunks(changes, 400).map((some) => sendChanges(created.id, me.id, some)),
  ]));
  return created.id;
}
const chunks = <T,>(list: T[], size: number) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size));
export const renameRoom = (roomId: string, name: string) => send(updateDoc(roomRef(roomId), { name: cleanRoomName(name) }));

export type Invite = { token: string; expiresAt: Date };
export type Invitation = { token: string; roomId: string; roomName: string; fromId: string; fromName: string; group: boolean };

const myInvites = (roomId: string, me: string) => query(collection(db(), "invites"), where("fromId", "==", me), where("roomId", "==", roomId));

/** The room's link, or null when there isn't one that works. */
export const watchInvite = (roomId: string, me: string, onInvite: (invite: Invite | null) => void, onError: (error: unknown) => void) =>
  watchList(myInvites(roomId, me), (token, data) => (data.group === true ? { token, expiresAt: (data.expiresAt as Timestamp).toDate() } : null),
    (list) => onInvite(list.filter((i) => i.expiresAt > new Date()).sort((a, b) => b.expiresAt.getTime() - a.expiresAt.getTime())[0] ?? null), onError);
export const revokeInvite = (token: string) => send(deleteDoc(doc(db(), "invites", token)));
/** One link for everyone. It lets friends in until the room is full, a week has passed, or it's cancelled. */
export async function createInvite(room: Room, me: Person): Promise<Invite> {
  const token = secret();
  const expiresAt = new Date(Date.now() + INVITE_DAYS * 86_400_000);
  await send(setDoc(doc(db(), "invites", token), { roomId: room.id, roomName: room.name, fromId: me.id, fromName: me.name, expiresAt: Timestamp.fromDate(expiresAt), group: true }));
  return { token, expiresAt };
}

/** Null when the link was used, cancelled, or is too old. */
export async function openInvitation(token: string): Promise<Invitation | null> {
  if (!/^[0-9a-f]{48}$/.test(token)) return null;
  const data = (await send(getDoc(doc(db(), "invites", token)))).data();
  if (!data || (data.expiresAt as Timestamp).toDate() < new Date()) return null;
  return { token, roomId: data.roomId, roomName: data.roomName, fromId: data.fromId, fromName: data.fromName, group: data.group === true };
}
/** Whether you're already in, for friends who open the link a second time. */
export const amIn = (roomId: string) => getDoc(roomRef(roomId)).then((found) => found.exists(), () => false);
export async function joinRoom(invitation: Invitation, me: Person) {
  const batch = writeBatch(db());
  batch.update(roomRef(invitation.roomId), { memberIds: arrayUnion(me.id), [`names.${me.id}`]: me.name, joinedWith: invitation.token, leftName: "" });
  if (!invitation.group) batch.delete(doc(db(), "invites", invitation.token));
  await send(batch.commit().catch((error) => {
    // The rules don't say why. The room filling up or the link being used a moment ago are the likely reasons.
    throw refused(error) ? new UserError("This link can’t be used now. The room may be full, or the link may have just been cancelled.") : error;
  }));
}

const refused = (error: unknown) => (error as { code?: string } | null)?.code === "permission-denied";

/** Everything you put in a room before it had a live board: your pieces, your notes, and links between you and others. */
async function oldThings(room: Room, me: string): Promise<DocumentReference[]> {
  if (!room.submitted[me]) return [];
  const found = await Promise.all([
    getDocs(piecesOf(room.id, me)), getDocs(query(sheetOf(room.id), where("authorId", "==", me))),
    ...openTo(room, me).map((id) => getDocs(linksOf(room.id, [me, id]))),
  ]);
  return found.flatMap((f) => f.docs.map((d) => d.ref));
}
/** Everyone's yes, minus yours and minus you. If you're invited back, they're asked about you again. */
const without = (room: Room, me: string) => Object.fromEntries(
  othersIn(room, me).map((id) => [id, (room.submitted[id] ?? []).filter((to) => to !== me)] as const).filter(([, yes]) => yes.length));
/** What you added to the board stays for the others, and so do your messages and notes. Your hearts go with you. The last person to leave closes the room for good. */
export async function leaveRoom(room: Room, me: string) {
  await send((async () => {
    const last = room.memberIds.length === 1;
    const [invites, old, ...all] = await Promise.all([
      getDocs(myInvites(room.id, me)), oldThings(room, me), ...(last ? [boardOf, photosOf, chatOf, heartsOf, notesOf].map((list) => getDocs(list(room.id))) : []),
    ]);
    const gone = [...invites.docs.map((d) => d.ref), ...old, ...(last ? [] : [doc(heartsOf(room.id), me)]), ...all.flatMap((list) => list.docs.map((d) => d.ref))];
    for (const some of chunks(gone, 400)) {
      const batch = writeBatch(db());
      for (const ref of some) batch.delete(ref);
      await batch.commit();
    }
    if (last) await deleteDoc(roomRef(room.id));
    else await updateDoc(roomRef(room.id), { memberIds: arrayRemove(me), [`names.${me}`]: deleteField(), submitted: without(room, me), leftName: room.names[me] ?? "" });
  })());
}
