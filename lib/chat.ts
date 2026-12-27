/** The words friends send each other inside a room. Everything here was written in someone else's browser, so it's checked first. */

export const MAX_MESSAGE = 500;
/** How many of the latest messages open with the chat. */
export const LATEST = 100;
/** What people can add to a message. The first word is what gets saved, and firestore.rules has the same six. */
export const REACTIONS = [["love", "❤️"], ["laugh", "😂"], ["fire", "🔥"], ["aww", "🥹"], ["clap", "👏"], ["wow", "😮"]] as const;
export type ReactionName = (typeof REACTIONS)[number][0];
export type Reaction = { name: ReactionName; emoji: string; /** The people who added it. */ by: string[] };
export type Message = {
  id: string;
  by: string;
  /** The writer's name when they wrote it, so it still shows after they leave. */
  name: string;
  text: string;
  /** In milliseconds. */
  at: number;
  /** Still on its way. */
  sending: boolean;
  /** The message this one answers. Only its name is kept, never its words, so deleting a message deletes it from replies too. */
  re: string | null;
  reactions: Reaction[];
};

export const cleanMessage = (input: string) => input.replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, MAX_MESSAGE);

export function readMessage(id: string, data: Record<string, unknown>, at: number, sending: boolean): Message | null {
  const text = typeof data.text === "string" ? cleanMessage(data.text) : "";
  if (!text || typeof data.by !== "string") return null;
  return {
    id, by: data.by, name: (typeof data.name === "string" && data.name.slice(0, 40)) || "Someone", text, at, sending,
    re: typeof data.re === "string" && /^[\w-]{1,40}$/.test(data.re) ? data.re : null, reactions: readReactions(data.reactions),
  };
}

/** Saved as a short list for each person, so two people reacting at once never undo each other. */
function readReactions(value: unknown): Reaction[] {
  const people = Object.entries(typeof value === "object" && value !== null ? value : {}).filter((e): e is [string, unknown[]] => Array.isArray(e[1]));
  return REACTIONS.map(([name, emoji]) => ({ name, emoji, by: people.filter(([, list]) => list.includes(name)).map(([id]) => id).sort() })).filter((r) => r.by.length > 0);
}

/** "(3) VOW", for the browser tab while someone is looking at another one. */
export const titleWith = (title: string, unread: number) => (unread > 0 ? `(${unread > 99 ? "99+" : unread}) ${title}` : title);

/** Whether a message starts a new group: someone else is talking, or a while has passed. */
export const startsGroup = (message: Message, before: Message | undefined) => !before || before.by !== message.by || message.at - before.at > 5 * 60_000;

/** Splits words from web links. Only ordinary web links become links. */
export function withLinks(text: string): { text: string; link: boolean }[] {
  return text.split(/(https?:\/\/[^\s<>"']+[^\s<>"'.,!?;:)\]])/g).filter(Boolean).map((part) => ({ text: part, link: /^https?:\/\//.test(part) && URL.canParse(part) }));
}
