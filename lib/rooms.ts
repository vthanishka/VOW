import { UserError } from "./names.ts";

/**
 * What a Room is made of. Everything here comes from the internet, some of it
 * written by another person's browser, so it's checked before it's shown.
 * firestore.rules decides who may read and write each part.
 */

export const INVITE_DAYS = 7;
/** A small group, so it stays between friends. firestore.rules enforces the same number. */
export const MAX_MEMBERS = 6;

export type Room = {
  id: string;
  name: string;
  /** Whoever has been here longest comes first, and is the one who can invite. */
  memberIds: string[];
  names: Record<string, string>;
  /** From before the live board: who each person had shared pieces with. Only used to tidy up when they leave. */
  submitted: Record<string, string[]>;
  /** The name of someone who left, until another person joins. */
  leftName: string;
};

export function cleanRoomName(input: string): string {
  const name = input.trim().replace(/\s+/g, " ");
  if (name.length > 60) throw new UserError("Use 60 characters or fewer.");
  return name || "Our room";
}

type Data = Record<string, unknown>;
const text = (value: unknown, max: number) => (typeof value === "string" ? value.slice(0, max) : "");
const record = (value: unknown) => (typeof value === "object" && value !== null ? (value as Data) : {});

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

export const othersIn = (room: Room, me: string) => room.memberIds.filter((id) => id !== me);
const saidYes = (room: Room, from: string, to: string) => Boolean(room.submitted[from]?.includes(to));
/** The people you can see, and who can see you: you've both said yes to each other. */
export const openTo = (room: Room, me: string) => othersIn(room, me).filter((id) => saidYes(room, me, id) && saidYes(room, id, me));
/** "Ben", "Ben and Cara", "Ben, Cara and Dan". */
export const namesOf = (room: Room, ids: string[]) => new Intl.ListFormat("en-GB").format(ids.map((id) => room.names[id] ?? "Someone"));

/** Someone's name as the room knows it. Whoever has left keeps the name on what they wrote. */
export const nameIn = (room: Room, id: string, written = "Someone who left") => room.names[id] ?? written;
export const firstName = (name: string) => name.split(" ")[0];

/** The same for both people, so each pair has one place. */
export const linkId = (a: string, b: string) => [a, b].sort().join("_");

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
