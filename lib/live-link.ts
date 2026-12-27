"use client";

import type { DatabaseReference } from "firebase/database";
import { firebaseApp, liveConfigured, usingEmulators } from "./firebase.ts";
import { pack, unpack, type Friend, type LiveLink, type Spot } from "./live.ts";

/** About 16 times a second. Friends' screens fill in the steps between. */
const SEND_EVERY = 60;
/** Someone who has stopped being heard from is taken off the board. */
const QUIET = 45_000;

export type Live = LiveLink & {
  cheer: (emoji: string) => void;
  typing: (now: boolean) => void;
  /** Whether friends can see your pointer right now. If not, moves go through the saved board instead, a little slower. */
  up: () => boolean;
  close: () => void;
};

/**
 * Joins a room's live channel. Its name is a long secret that only the room's
 * members can read, so nobody else can find it. When the channel can't be
 * reached, `slowly` is asked to pass on what's being dragged.
 */
export function joinLive(channel: string, me: { id: string; name: string }, slowly: (moving: ReadonlyMap<string, Spot>) => void): Live {
  let friends: Friend[] = [], up = false, closed = false;
  let at: Friend["at"] = null, moving: ReadonlyMap<string, Spot> = new Map(), cheer: Friend["cheer"] = null, typing = false;
  let timer: ReturnType<typeof setTimeout> | null = null, write: (() => void) | null = null;
  const listeners = new Set<() => void>(), stops: (() => void)[] = [];
  const tell = () => listeners.forEach((listener) => listener());

  function send() {
    timer = null;
    if (!closed) write?.();
  }
  const soon = () => { timer ??= setTimeout(send, SEND_EVERY); };

  if (liveConfigured) {
    void import("firebase/database").then(({ connectDatabaseEmulator, getDatabase, onDisconnect, onValue, ref, remove, set }) => {
      if (closed) return;
      const database = getDatabase(firebaseApp());
      if (usingEmulators && !emulated) { emulated = true; connectDatabaseEmulator(database, "127.0.0.1", 9000); }
      const room = ref(database, `live/${channel}`), mine: DatabaseReference = ref(database, `live/${channel}/${me.id}`);
      const heard = new Map<string, { text: string; when: number }>();
      let known: Record<string, unknown> = {}, connected = false, allowed = false;
      const settle = () => { up = connected && allowed; if (!up) friends = []; tell(); };
      const read = () => {
        const now = Date.now();
        friends = Object.entries(known).filter(([id]) => id !== me.id).flatMap(([id, value]) => {
          const text = JSON.stringify(value), last = heard.get(id);
          if (last?.text !== text) heard.set(id, { text, when: now });
          return now - heard.get(id)!.when < QUIET ? [unpack(id, value)] : [];
        });
        tell();
      };
      let beat = 0;
      write = () => { if (connected) void set(mine, { ...pack(me.name, at, moving, cheer, typing), b: beat }).catch(() => { allowed = false; settle(); }); };
      stops.push(
        onValue(ref(database, ".info/connected"), (found) => {
          connected = found.val() === true;
          if (connected) {
            void onDisconnect(mine).remove();
            write?.();
          }
          settle();
        }),
        onValue(room, (found) => { allowed = true; known = (found.val() as Record<string, unknown> | null) ?? {}; up = connected; read(); }, () => { allowed = false; settle(); }),
        () => void remove(mine).catch(() => {}),
      );
      // Says "still here" while nothing moves, and clears out anyone who vanished.
      const pulse = setInterval(() => { beat = (beat + 1) % 1000; write?.(); read(); }, 15_000);
      stops.push(() => clearInterval(pulse));
    }).catch(() => {});
  }

  return {
    point(next) { at = next; if (up) soon(); },
    move(next) {
      moving = new Map(next);
      if (!up) return slowly(moving);
      // The last message says everything has been put down, so it never waits.
      if (next.size) soon();
      else { if (timer) clearTimeout(timer); send(); }
    },
    cheer(emoji) { cheer = { emoji, n: Date.now() }; soon(); },
    typing(now) { if (now !== typing) { typing = now; soon(); } },
    friends: () => friends,
    onFriends(listener) { listeners.add(listener); return () => void listeners.delete(listener); },
    up: () => up,
    close() {
      closed = true;
      if (timer) clearTimeout(timer);
      for (const stop of stops) stop();
      listeners.clear();
    },
  };
}
let emulated = false;
