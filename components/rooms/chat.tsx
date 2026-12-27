"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { MessageCircle, Reply, SendHorizontal, SmilePlus, Trash2, X } from "lucide-react";
import { littleHearts } from "@/components/cute";
import { useFriends } from "@/components/editor/friends";
import { cleanMessage, MAX_MESSAGE, REACTIONS, startsGroup, titleWith, withLinks, type Message, type ReactionName } from "@/lib/chat";
import { friendColor } from "@/lib/live";
import type { Live } from "@/lib/live-link";
import { nameIn, namesOf, roomMessage, type Room } from "@/lib/rooms";
import { deleteMessage, react, readOldMessage, sendMessage, watchChat } from "@/lib/rooms-store";
import "./chat.css";

const time = new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "2-digit", hour12: true });
const day = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short" });
export const when = (at: number) => (new Date(at).toDateString() === new Date().toDateString() ? time.format(at) : `${day.format(at)}, ${time.format(at)}`);

/** Where someone read up to, remembered in this browser. */
const seenKey = (roomId: string, me: string) => `vow:chat:${roomId}:${me}`;
const readSeen = (key: string) => { try { return Number(localStorage.getItem(key)) || 0; } catch { return 0; } };

/** Whether this tab is the one being looked at. */
function useVisible() {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const look = () => setVisible(document.visibilityState === "visible");
    look();
    document.addEventListener("visibilitychange", look);
    return () => document.removeEventListener("visibilitychange", look);
  }, []);
  return visible;
}

/** The room's conversation. It listens while the chat is closed too, so new messages can be counted. */
export function useChat(room: Room, me: string) {
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [problem, setProblem] = useState("");
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(0);
  const key = seenKey(room.id, me);
  const visible = useVisible();
  useEffect(() => {
    setSeen(readSeen(key));
    // Reading it in another tab counts here too.
    const read = (event: StorageEvent) => { if (event.key === key) setSeen(readSeen(key)); };
    addEventListener("storage", read);
    return () => removeEventListener("storage", read);
  }, [key]);
  useEffect(() => watchChat(room.id, (list) => { setMessages(list); setProblem(""); }, (error) => setProblem(roomMessage(error))), [room.id]);
  const last = messages?.at(-1)?.at ?? 0;
  useEffect(() => {
    if (!open || !visible || last <= seen) return;
    setSeen(last);
    try { localStorage.setItem(key, String(last)); } catch { /* It only forgets what was read. */ }
  }, [open, visible, last, seen, key]);
  const unread = messages?.filter((m) => m.by !== me && m.at > seen) ?? [], waiting = unread.length;
  // While you're in another tab, this one's title counts what's new.
  useEffect(() => {
    if (visible || !waiting) return;
    const title = document.title;
    document.title = titleWith(title, waiting);
    return () => { document.title = title; };
  }, [visible, waiting]);
  return { messages, problem, setProblem, open, setOpen, unread };
}
type Chat = ReturnType<typeof useChat>;

/** Opens the chat, counts what's new, and shows the newest message for a moment. */
export function ChatButton({ chat }: { chat: Chat }) {
  const { open, setOpen, unread } = chat;
  const newest = unread.at(-1);
  const [peek, setPeek] = useState<Message | null>(null);
  const arrivedAt = useRef(0);
  useEffect(() => { arrivedAt.current = Date.now(); }, []);
  useEffect(() => {
    // Not for messages from before you came in.
    if (!newest || open || newest.at < arrivedAt.current - 2000) return setPeek(null);
    setPeek(newest);
    const timer = setTimeout(() => setPeek(null), 6000);
    return () => clearTimeout(timer);
  }, [newest?.id, open]);
  return (
    <span className="chat-door">
      <button type="button" className="icon-button" aria-label={unread.length ? `Chat, ${unread.length} new` : "Chat"} title="Chat" aria-expanded={open} onClick={() => setOpen(!open)}>
        <MessageCircle size={19} aria-hidden />{unread.length > 0 && <b aria-hidden>{unread.length > 9 ? "9+" : unread.length}</b>}
      </button>
      {peek && <button type="button" className="chat-peek" onClick={() => setOpen(true)}><strong>{peek.name.split(" ")[0]}</strong> {peek.text}</button>}
    </span>
  );
}

/** The messages that replies point to, when they're no longer in the list. Null for a deleted one. */
function useQuoted(roomId: string, messages: Message[] | null) {
  const [old, setOld] = useState<ReadonlyMap<string, Message | null>>(new Map());
  const asked = useRef(new Set<string>());
  const listed = new Map(messages?.map((m) => [m.id, m]));
  const missing = [...new Set(messages?.flatMap((m) => (m.re && !listed.has(m.re) ? [m.re] : [])))].join();
  useEffect(() => {
    for (const id of missing.split(",").filter((id) => id && !asked.current.has(id))) {
      asked.current.add(id);
      readOldMessage(roomId, id).then((found) => setOld((known) => new Map(known).set(id, found)), () => asked.current.delete(id));
    }
  }, [roomId, missing]);
  return { listed, quoted: (id: string) => listed.get(id) ?? old.get(id) };
}

export function ChatPanel({ chat, room, me, link }: { chat: Chat; room: Room; me: { id: string; name: string }; link: Live | undefined }) {
  const { messages, problem, setProblem, setOpen } = chat;
  const [text, setText] = useState("");
  /** The message whose reactions and buttons are showing. */
  const [picked, setPicked] = useState<string | null>(null);
  const [replying, setReplying] = useState<string | null>(null);
  const [lit, setLit] = useState<string | null>(null);
  const list = useRef<HTMLOListElement>(null), box = useRef<HTMLTextAreaElement>(null), low = useRef(true);
  const quiet = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const typing = useFriends(link).filter((f) => f.typing).map((f) => f.id);
  const { listed, quoted } = useQuoted(room.id, messages);
  // Gone if its writer deletes it in the meantime.
  const answering = replying ? listed.get(replying) : undefined;
  // People who left keep the name on their messages.
  const written = new Map(messages?.map((m) => [m.by, m.name]));
  const nameOf = (id: string) => (id === me.id ? "You" : nameIn(room, id, written.get(id)));

  useEffect(() => { if (matchMedia("(hover: hover)").matches) box.current?.focus(); }, []);
  // Follows the conversation, unless someone has scrolled up to read.
  useLayoutEffect(() => { if (low.current) list.current?.scrollTo(0, list.current.scrollHeight); }, [messages, typing.length, answering?.id]);
  useEffect(() => { if (picked) row(picked)?.scrollIntoView({ block: "nearest" }); }, [picked]);
  useEffect(() => {
    if (!lit) return;
    const timer = setTimeout(() => setLit(null), 1600);
    return () => clearTimeout(timer);
  }, [lit]);
  const stopTyping = useCallback(() => { clearTimeout(quiet.current); link?.typing(false); }, [link]);
  useEffect(() => stopTyping, [stopTyping]);
  const row = (id: string) => list.current?.querySelector<HTMLElement>(`[data-id="${id}"]`);

  function write(value: string) {
    setText(value);
    clearTimeout(quiet.current);
    link?.typing(Boolean(value.trim()));
    quiet.current = setTimeout(() => link?.typing(false), 3500);
  }
  function submit(event?: FormEvent) {
    event?.preventDefault();
    const words = cleanMessage(text), re = answering?.id ?? null;
    if (!words) return;
    low.current = true;
    setText("");
    setReplying(null);
    setPicked(null);
    setProblem("");
    stopTyping();
    sendMessage(room.id, me, words, re).catch((error) => {
      setProblem(roomMessage(error));
      // Give the words back, unless something new is being written.
      setText((now) => now || words);
      setReplying((now) => now ?? re);
    });
    box.current?.focus();
  }
  function answer(id: string) {
    setReplying(id);
    setPicked(null);
    box.current?.focus();
  }
  function toggle(m: Message, name: ReactionName, from: Element) {
    const on = !m.reactions.some((r) => r.name === name && r.by.includes(me.id));
    if (on && name === "love") littleHearts(from, 4);
    setProblem("");
    react(room.id, me.id, m.id, name, on).catch((error) => {
      const code = (error as { code?: string }).code;
      setProblem(code === "not-found" || code === "permission-denied" ? "That message was just deleted." : roomMessage(error));
    });
  }
  function jump(id: string) {
    const to = row(id), box = list.current;
    if (!to || !box) return;
    const top = box.scrollTop + to.getBoundingClientRect().top - box.getBoundingClientRect().top - (box.clientHeight - to.clientHeight) / 2;
    box.scrollTo({ top, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    setLit(id);
  }
  /** Up and down choose a message, so its buttons can be reached without passing every other one. */
  function onListKey(event: KeyboardEvent) {
    if ((event.key !== "ArrowUp" && event.key !== "ArrowDown") || !messages?.length) return;
    event.preventDefault();
    const at = messages.findIndex((m) => m.id === picked), by = event.key === "ArrowUp" ? -1 : 1;
    setPicked(messages[at < 0 ? messages.length - 1 : Math.max(0, Math.min(messages.length - 1, at + by))].id);
    list.current?.focus();
  }

  return (
    <aside className="chat" aria-label="Room chat" onKeyDown={(e) => {
      // The board's own keys, such as Delete, must not hear any of this.
      e.stopPropagation();
      if (e.key !== "Escape") return;
      if (picked) { setPicked(null); list.current?.focus(); } else if (answering) setReplying(null); else setOpen(false);
    }}>
      <header>
        <h2>Chat</h2>
        <button type="button" className="icon-button" aria-label="Close chat" onClick={() => setOpen(false)}><X size={18} aria-hidden /></button>
      </header>
      <ol ref={list} role="log" aria-label="Messages" aria-describedby="chat-keys" tabIndex={0} onKeyDown={onListKey}
        onScroll={(e) => { const l = e.currentTarget; low.current = l.scrollHeight - l.scrollTop - l.clientHeight < 60; }}>
        {messages?.length === 0 && <li className="chat-empty"><strong>So quiet in here.</strong>Plan the trip, pick the photos, hype each other up.</li>}
        {messages?.map((m, i) => {
          const mine = m.by === me.id, first = startsGroup(m, messages[i - 1]), open = picked === m.id && !m.sending, name = nameIn(room, m.by, m.name);
          const remove = () => { setPicked(null); deleteMessage(room.id, m.id).catch((error) => setProblem(roomMessage(error))); };
          return (
            <li key={m.id} data-id={m.id} data-mine={mine || undefined} data-first={first || undefined} data-sending={m.sending || undefined} data-open={open || undefined} data-lit={lit === m.id || undefined}>
              {first && <span className="chat-who">{!mine && <strong style={{ color: friendColor(room.memberIds, m.by) }}>{name}</strong>} {when(m.at)}</span>}
              <div className="chat-bubble">
                <div className="chat-words" onClick={(e) => {
                  if ((e.target as Element).closest("a, button") || getSelection()?.toString() || m.sending) return;
                  setPicked(open ? null : m.id);
                }}>
                  {m.re && <Quote message={quoted(m.re)} name={nameOf} onJump={listed.has(m.re) ? () => jump(m.re!) : undefined} />}
                  <p>{withLinks(m.text).map((part, n) => (part.link ? <a key={n} href={part.text} target="_blank" rel="noreferrer nofollow">{part.text}</a> : part.text))}</p>
                </div>
                {!m.sending && !open && (
                  <span className="chat-do">
                    <button type="button" tabIndex={-1} className="icon-button" aria-label={`React to ${mine ? "this message" : name}`} title="React" onClick={() => setPicked(m.id)}><SmilePlus size={15} aria-hidden /></button>
                    <button type="button" tabIndex={-1} className="icon-button" aria-label={`Reply to ${mine ? "yourself" : name}`} title="Reply" onClick={() => answer(m.id)}><Reply size={15} aria-hidden /></button>
                    {mine && <button type="button" tabIndex={-1} className="icon-button" aria-label="Delete this message" title="Delete" onClick={remove}><Trash2 size={14} aria-hidden /></button>}
                  </span>
                )}
              </div>
              {m.reactions.length > 0 && (
                <span className="chat-reactions">
                  {m.reactions.map((r) => {
                    const names = new Intl.ListFormat("en-GB").format(r.by.map(nameOf));
                    return (
                      <button key={r.name} type="button" tabIndex={open ? 0 : -1} data-mine={r.by.includes(me.id) || undefined} aria-pressed={r.by.includes(me.id)} aria-label={`${r.emoji} from ${names}`} title={names} disabled={m.sending}
                        onClick={(e) => toggle(m, r.name, e.currentTarget)}><span key={r.by.length}>{r.emoji}</span> {r.by.length}{open && <em>{names}</em>}</button>
                    );
                  })}
                </span>
              )}
              {open && (
                <span className="chat-choices" role="group" aria-label="This message">
                  {REACTIONS.map(([key, emoji]) => (
                    <button key={key} type="button" aria-label={`React ${emoji}`} onClick={(e) => { toggle(m, key, e.currentTarget); setPicked(null); }}>{emoji}</button>
                  ))}
                  <i aria-hidden />
                  <button type="button" aria-label="Reply" title="Reply" onClick={() => answer(m.id)}><Reply size={17} aria-hidden /></button>
                  {mine && <button type="button" aria-label="Delete this message" title="Delete" onClick={remove}><Trash2 size={16} aria-hidden /></button>}
                </span>
              )}
            </li>
          );
        })}
      </ol>
      <span id="chat-keys" className="visually-hidden">Press up or down to choose a message, then Tab to react or reply.</span>
      <p className="chat-typing" role="status">{typing.length > 0 && <>{namesOf(room, typing)} {typing.length === 1 ? "is" : "are"} typing<i /><i /><i /></>}</p>
      {problem && <p role="alert" className="error">{problem}</p>}
      {answering && (
        <div className="chat-answering">
          <Reply size={16} aria-hidden />
          <span><strong>Replying to {answering.by === me.id ? "yourself" : nameOf(answering.by)}</strong><span>{answering.text}</span></span>
          <button type="button" className="icon-button" aria-label="Don’t reply" onClick={() => { setReplying(null); box.current?.focus(); }}><X size={16} aria-hidden /></button>
        </div>
      )}
      <form onSubmit={submit}>
        <textarea ref={box} rows={1} aria-label="Your message" placeholder={answering ? "Write your reply" : "Say something"} maxLength={MAX_MESSAGE} value={text} onChange={(e) => write(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(); } }} />
        <button type="submit" className="primary icon-button" aria-label="Send" disabled={!text.trim()}><SendHorizontal size={18} aria-hidden /></button>
      </form>
    </aside>
  );
}

/** What a reply answers. `undefined` while an older message is on its way. */
function Quote({ message, name, onJump }: { message: Message | null | undefined; name: (id: string) => string; onJump: (() => void) | undefined }) {
  if (!message) return <span className="chat-quote" data-gone>{message === null ? "Deleted message" : "Earlier message"}</span>;
  const words = <><strong>{name(message.by)}</strong><span>{message.text}</span></>;
  return onJump
    ? <button type="button" tabIndex={-1} className="chat-quote" title="Go to this message" onClick={onJump}>{words}</button>
    : <span className="chat-quote">{words}</span>;
}
