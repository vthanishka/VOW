"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { MessageCircle, SendHorizontal, Trash2, X } from "lucide-react";
import { useFriends } from "@/components/editor/friends";
import { cleanMessage, MAX_MESSAGE, startsGroup, withLinks, type Message } from "@/lib/chat";
import { friendColor } from "@/lib/live";
import type { Live } from "@/lib/live-link";
import { namesOf, roomMessage, type Room } from "@/lib/rooms";
import { deleteMessage, sendMessage, watchChat } from "@/lib/rooms-store";
import "./chat.css";

const time = new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "2-digit", hour12: true });
const day = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short" });
const when = (at: number) => (new Date(at).toDateString() === new Date().toDateString() ? time.format(at) : `${day.format(at)}, ${time.format(at)}`);

/** Where someone read up to, remembered in this browser. */
const seenKey = (roomId: string, me: string) => `vow:chat:${roomId}:${me}`;
const readSeen = (key: string) => { try { return Number(localStorage.getItem(key)) || 0; } catch { return 0; } };

/** The room's conversation. It listens while the chat is closed too, so new messages can be counted. */
export function useChat(room: Room, me: string) {
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [problem, setProblem] = useState("");
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(0);
  const key = seenKey(room.id, me);
  useEffect(() => setSeen(readSeen(key)), [key]);
  useEffect(() => watchChat(room.id, (list) => { setMessages(list); setProblem(""); }, (error) => setProblem(roomMessage(error))), [room.id]);
  const last = messages?.at(-1)?.at ?? 0;
  useEffect(() => {
    if (!open || last <= seen) return;
    setSeen(last);
    try { localStorage.setItem(key, String(last)); } catch { /* It only forgets what was read. */ }
  }, [open, last, seen, key]);
  const unread = messages?.filter((m) => m.by !== me && m.at > seen) ?? [];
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

export function ChatPanel({ chat, room, me, link }: { chat: Chat; room: Room; me: { id: string; name: string }; link: Live | undefined }) {
  const { messages, problem, setProblem, setOpen } = chat;
  const [text, setText] = useState("");
  const list = useRef<HTMLOListElement>(null), box = useRef<HTMLTextAreaElement>(null), low = useRef(true);
  const quiet = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const typing = useFriends(link).filter((f) => f.typing).map((f) => f.id);
  const count = messages?.length ?? 0;

  useEffect(() => { if (matchMedia("(hover: hover)").matches) box.current?.focus(); }, []);
  // Follows the conversation, unless someone has scrolled up to read.
  useLayoutEffect(() => { if (low.current) list.current?.scrollTo(0, list.current.scrollHeight); }, [count, typing.length]);
  const stopTyping = useCallback(() => { clearTimeout(quiet.current); link?.typing(false); }, [link]);
  useEffect(() => stopTyping, [stopTyping]);

  function write(value: string) {
    setText(value);
    clearTimeout(quiet.current);
    link?.typing(Boolean(value.trim()));
    quiet.current = setTimeout(() => link?.typing(false), 3500);
  }
  function submit(event?: FormEvent) {
    event?.preventDefault();
    const words = cleanMessage(text);
    if (!words) return;
    low.current = true;
    setText("");
    setProblem("");
    stopTyping();
    sendMessage(room.id, me, words).catch((error) => {
      setProblem(roomMessage(error));
      // Give the words back, unless something new is being written.
      setText((now) => now || words);
    });
    box.current?.focus();
  }

  return (
    <aside className="chat" aria-label="Room chat" onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}>
      <header>
        <h2>Chat</h2>
        <button type="button" className="icon-button" aria-label="Close chat" onClick={() => setOpen(false)}><X size={18} aria-hidden /></button>
      </header>
      <ol ref={list} role="log" aria-label="Messages" tabIndex={0}
        onScroll={(e) => { const l = e.currentTarget; low.current = l.scrollHeight - l.scrollTop - l.clientHeight < 60; }}>
        {messages?.length === 0 && <li className="chat-empty"><strong>So quiet in here.</strong>Plan the trip, pick the photos, hype each other up.</li>}
        {messages?.map((m, i) => {
          const mine = m.by === me.id, first = startsGroup(m, messages[i - 1]);
          return (
            <li key={m.id} data-mine={mine || undefined} data-first={first || undefined} data-sending={m.sending || undefined}>
              {first && <span className="chat-who">{!mine && <strong style={{ color: friendColor(room.memberIds, m.by) }}>{m.name}</strong>} {when(m.at)}</span>}
              <p>{withLinks(m.text).map((part, n) => (part.link ? <a key={n} href={part.text} target="_blank" rel="noreferrer nofollow">{part.text}</a> : part.text))}</p>
              {mine && !m.sending && <button type="button" className="icon-button" aria-label="Delete this message" title="Delete" onClick={() => deleteMessage(room.id, m.id).catch((error) => setProblem(roomMessage(error)))}><Trash2 size={14} aria-hidden /></button>}
            </li>
          );
        })}
      </ol>
      <p className="chat-typing" role="status">{typing.length > 0 && <>{namesOf(room, typing)} {typing.length === 1 ? "is" : "are"} typing<i /><i /><i /></>}</p>
      {problem && <p role="alert" className="error">{problem}</p>}
      <form onSubmit={submit}>
        <textarea ref={box} rows={1} aria-label="Your message" placeholder="Say something" maxLength={MAX_MESSAGE} value={text} onChange={(e) => write(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(); } }} />
        <button type="submit" className="primary icon-button" aria-label="Send" disabled={!text.trim()}><SendHorizontal size={18} aria-hidden /></button>
      </form>
    </aside>
  );
}
