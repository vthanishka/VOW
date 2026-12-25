import { UserError } from "./names.ts";
import { isElement, isImage } from "./repository.ts";
import type { BoardElement, ImageAsset } from "./types.ts";

/**
 * What a Room is made of. Everything here comes from the internet, some of it
 * written by another person's browser, so it's checked before it's shown.
 * firestore.rules decides who may read and write each part.
 */

export const MAX_PIECES = 12;
export const MAX_MEANING = 400;
export const INVITE_DAYS = 7;
/** A small group, so it stays between friends. firestore.rules enforces the same number. */
export const MAX_MEMBERS = 6;

export type Room = {
  id: string;
  name: string;
  /** Whoever has been here longest comes first, and is the one who can invite. */
  memberIds: string[];
  names: Record<string, string>;
  /** Who each person has said yes to. They named everyone who was here at the time, so nobody who joins later is included. */
  submitted: Record<string, string[]>;
  /** The name of someone who left, until another person joins. */
  leftName: string;
};

/** A copy of one item from a board, with what it means to its owner. */
export type Piece = { id: string; ownerId: string; meaning: string; element: BoardElement; image: ImageAsset | null };

export type LinkKind = "connection" | "contrast";
/** Two pieces, one from each person, and what lies between them. */
export type Link = {
  id: string;
  kind: LinkKind;
  /** The two people whose pieces these are. Nobody else can read it. */
  between: [string, string];
  pieceIds: [string, string];
  note: string;
  /** Whether each person thinks it's true. */
  answers: Record<string, boolean>;
};

/** Something on the Shared Sheet. Positions and widths are percentages, so they suit any screen. */
export type SheetItem = {
  id: string;
  authorId: string;
  /** The revealed piece it shows, or null for a note. */
  pieceId: string | null;
  text: string;
  color: string;
  x: number;
  y: number;
  width: number;
  rotation: number;
  /** Higher is nearer the front. */
  z: number;
};

export function cleanRoomName(input: string): string {
  const name = input.trim().replace(/\s+/g, " ");
  if (name.length > 60) throw new UserError("Use 60 characters or fewer.");
  return name || "Our room";
}

type Data = Record<string, unknown>;
const text = (value: unknown, max: number) => (typeof value === "string" ? value.slice(0, max) : "");
const number = (value: unknown, low: number, high: number) => (Number.isFinite(value) ? Math.max(low, Math.min(high, value as number)) : low);
const record = (value: unknown) => (typeof value === "object" && value !== null ? (value as Data) : {});
const flags = (value: unknown) => Object.fromEntries(Object.entries(record(value)).filter((e): e is [string, boolean] => typeof e[1] === "boolean"));

const people = (value: unknown) => (Array.isArray(value) ? value.filter((m): m is string => typeof m === "string") : []);

export function readRoom(id: string, data: Data): Room {
  return {
    id,
    name: text(data.name, 60) || "Our room",
    memberIds: people(data.memberIds),
    names: Object.fromEntries(Object.entries(record(data.names)).map(([key, name]) => [key, text(name, 40) || "Someone"])),
    submitted: Object.fromEntries(Object.entries(record(data.submitted)).map(([key, yes]) => [key, people(yes)])),
    leftName: text(data.leftName, 40),
  };
}

const PICTURE = /^(https:\/\/|\/(?!\/)|data:image\/(webp|jpeg|png);base64,)/;
const webLink = (url: string | null) => (url && /^https:\/\//.test(url) ? url : null);

/** Returns null for anything damaged. A link that isn't an ordinary web address is dropped. */
export function readPiece(id: string, ownerId: string, data: Data): Piece | null {
  try {
    const { element, image } = JSON.parse(String(data.content));
    if (!isElement(element) || (element.type === "image" && !isImage(image))) return null;
    if (image && (!PICTURE.test(image.thumbUrl) || !PICTURE.test(image.fullUrl))) return null;
    return {
      id, ownerId, meaning: text(data.meaning, MAX_MEANING), element,
      image: image ? { ...image, sourceUrl: webLink(image.sourceUrl), creatorUrl: webLink(image.creatorUrl) } : null,
    };
  } catch {
    return null;
  }
}

/** What gets sent for one item. Its name in Layers and place on the board stay private. */
export function pieceContent(e: BoardElement, image: ImageAsset | null): string {
  const { name: _, ...element } = e;
  return JSON.stringify({ element: { ...element, id: "piece", x: 0, y: 0, rotation: 0, locked: false, hidden: false }, image });
}

export function readLink(id: string, between: [string, string], data: Data): Link | null {
  const ids = data.pieceIds;
  if (!Array.isArray(ids) || ids.length !== 2 || !ids.every((i) => typeof i === "string")) return null;
  return { id, kind: data.kind === "contrast" ? "contrast" : "connection", between, pieceIds: [ids[0], ids[1]], note: text(data.note, 300), answers: flags(data.answers) };
}

export function readSheetItem(id: string, data: Data): SheetItem {
  return {
    id, authorId: text(data.authorId, 200), pieceId: text(data.pieceId, 200) || null, text: text(data.text, 300),
    color: text(data.color, 9) || "#efdc9c", x: number(data.x, 0, 100), y: number(data.y, 0, 100),
    width: number(data.width, 8, 60), rotation: number(data.rotation, -180, 180), z: number(data.z, 0, 1e15),
  };
}

export const othersIn = (room: Room, me: string) => room.memberIds.filter((id) => id !== me);
export const hasConfirmed = (room: Room, id: string) => Boolean(room.submitted[id]?.length);
const saidYes = (room: Room, from: string, to: string) => Boolean(room.submitted[from]?.includes(to));
/** The people you can see, and who can see you: you've both said yes to each other. */
export const openTo = (room: Room, me: string) => othersIn(room, me).filter((id) => saidYes(room, me, id) && saidYes(room, id, me));
/** People who joined after you confirmed. They see nothing of yours until you say so. */
export const newTo = (room: Room, me: string) => (hasConfirmed(room, me) ? othersIn(room, me).filter((id) => !saidYes(room, me, id)) : []);
/** The Shared Sheet belongs to everyone who has confirmed, so each of them has to have said yes to you first. */
export const sheetWaitsFor = (room: Room, me: string) => othersIn(room, me).filter((id) => hasConfirmed(room, id) && !saidYes(room, id, me));

/** "Ben", "Ben and Cara", "Ben, Cara and Dan". */
export const namesOf = (room: Room, ids: string[]) => new Intl.ListFormat("en-GB").format(ids.map((id) => room.names[id] ?? "Someone"));

/** Where a room has got to for one person, in a few words. */
export function roomStatus(room: Room, me: string): string {
  const others = othersIn(room, me), open = openTo(room, me), fresh = newTo(room, me);
  if (!others.length) return room.leftName ? `${room.leftName} left` : "Waiting for someone to join";
  if (!hasConfirmed(room, me)) {
    const ready = others.filter((id) => hasConfirmed(room, id));
    return ready.length ? `${namesOf(room, ready)} ${ready.length > 1 ? "are" : "is"} ready. Your turn` : "Choosing what to share";
  }
  if (fresh.length) return `${namesOf(room, fresh)} joined. Show them too?`;
  if (open.length === others.length) return "Revealed";
  return `${open.length ? "Revealed. Still waiting" : "Waiting"} for ${namesOf(room, others.filter((id) => !open.includes(id)))}`;
}

/** The same for both people, so the same suggestion never becomes two links. */
export const linkId = (a: string, b: string) => [a, b].sort().join("_");

const IGNORED = new Set((
  "about after again all also always and another any are around because been before being both but came can could did does doing done dont down each even ever every " +
  "feel feels felt for from get gets getting give going gone good got had has have having her here him his how into its just kind know like liked little look looks made make makes " +
  "many maybe more most much myself need never new not now off one only other our out over own really reminds same see should since some someone something still such take than " +
  "that the their them then there these they thing things think this those time too two under until very want wanted wants was way well went were what when where which " +
  "while who why will with without would you your mean means photo picture image sticker circle rectangle empty text note tape paper"
).split(" "));
const OPPOSITES = [
  ["slow", "fast"], ["quiet", "loud"], ["city", "countryside"], ["city", "nature"], ["alone", "together"], ["home", "away"], ["home", "travel"], ["stay", "leave"],
  ["old", "modern"], ["small", "big"], ["simple", "busy"], ["calm", "wild"], ["night", "morning"], ["rest", "work"], ["safe", "adventure"], ["summer", "winter"], ["mountain", "sea"],
];

/** "Mornings" and "morning" count as the same word. */
const stem = (word: string) => (word.length > 4 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word);
/** Each word's plain form, with the word as it was written. */
function wordsOf(piece: Piece): Map<string, string> {
  const own = piece.element.type === "text" || piece.element.type === "note" ? piece.element.text : piece.image?.title ?? "";
  const words = `${piece.meaning} ${own}`.toLowerCase().replace(/[’']/g, "").match(/\p{L}{3,}/gu) ?? [];
  return new Map(words.filter((w) => !IGNORED.has(w)).map((w) => [stem(w), w]));
}

export type Suggestion = Pick<Link, "id" | "kind" | "pieceIds" | "note">;

/**
 * Pairs worth talking about between two people. It only compares words and photos both people chose
 * to share, says exactly what it noticed, and leaves the meaning to them.
 */
export function suggestLinks(pieces: Piece[]): Suggestion[] {
  const [first] = [...new Set(pieces.map((p) => p.ownerId))].sort();
  const found: (Suggestion & { strength: number })[] = [];
  for (const a of pieces.filter((p) => p.ownerId === first)) {
    for (const b of pieces.filter((p) => p.ownerId !== first)) {
      const pair = { id: linkId(a.id, b.id), pieceIds: [a.id, b.id] as [string, string] };
      if (a.image && a.image.id === b.image?.id) {
        found.push({ ...pair, kind: "connection", note: "You both chose the same photo.", strength: 10 });
        continue;
      }
      const [wordsA, wordsB] = [wordsOf(a), wordsOf(b)];
      const shared = [...wordsA].filter(([w]) => wordsB.has(w)).map(([, written]) => written).slice(0, 3);
      if (shared.length) {
        found.push({ ...pair, kind: "connection", note: `Both mention ${shared.map((w) => `“${w}”`).join(" and ")}.`, strength: shared.length });
        continue;
      }
      const opposite = OPPOSITES.flatMap(([x, y]) => [[x, y], [y, x]]).find(([x, y]) => wordsA.has(x) && wordsB.has(y));
      if (opposite) found.push({ ...pair, kind: "contrast", note: `One mentions “${opposite[0]}”, the other “${opposite[1]}”.`, strength: 0 });
    }
  }
  return found.sort((x, y) => y.strength - x.strength || x.id.localeCompare(y.id)).slice(0, 8).map(({ strength: _, ...s }) => s);
}

/** Said no by either: set aside. Said yes by both: agreed. Otherwise waiting for an answer. */
export function linkState(link: Link): "agreed" | "aside" | "waiting" {
  const answers = link.between.map((id) => link.answers[id]);
  return answers.includes(false) ? "aside" : answers.every(Boolean) ? "agreed" : "waiting";
}

const MESSAGES: Record<string, string> = {
  "permission-denied": "This room isn’t open to you. It may have been deleted, or you may have left it.",
  unavailable: "VOW can’t reach Rooms. Check your connection and try again.",
  "failed-precondition": "Rooms aren’t set up in Firebase yet. Create the Firestore database first.",
  "not-found": "That’s gone. Someone may have removed it.",
  "resource-exhausted": "Rooms have reached today’s free limit. Try again tomorrow.",
};
/** Turns any problem from the database into something a person can act on. */
export function roomMessage(error: unknown): string {
  if (error instanceof UserError) return error.message;
  const code = (error as { code?: string } | null)?.code?.replace("firestore/", "");
  return code && Object.hasOwn(MESSAGES, code) ? MESSAGES[code] : "Something went wrong. Try again.";
}
