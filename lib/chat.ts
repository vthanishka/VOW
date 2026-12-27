/** The words friends send each other inside a room. Everything here was written in someone else's browser, so it's checked first. */

export const MAX_MESSAGE = 500;
/** How many of the latest messages open with the chat. */
export const LATEST = 100;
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
};

export const cleanMessage = (input: string) => input.replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, MAX_MESSAGE);

export function readMessage(id: string, data: Record<string, unknown>, at: number, sending: boolean): Message | null {
  const text = typeof data.text === "string" ? cleanMessage(data.text) : "";
  if (!text || typeof data.by !== "string") return null;
  return { id, by: data.by, name: (typeof data.name === "string" && data.name.slice(0, 40)) || "Someone", text, at, sending };
}

/** Whether a message starts a new group: someone else is talking, or a while has passed. */
export const startsGroup = (message: Message, before: Message | undefined) => !before || before.by !== message.by || message.at - before.at > 5 * 60_000;

/** Splits words from web links. Only ordinary web links become links. */
export function withLinks(text: string): { text: string; link: boolean }[] {
  return text.split(/(https?:\/\/[^\s<>"']+[^\s<>"'.,!?;:)\]])/g).filter(Boolean).map((part) => ({ text: part, link: /^https?:\/\//.test(part) && URL.canParse(part) }));
}
