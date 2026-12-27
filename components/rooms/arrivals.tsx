"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { littleHearts } from "@/components/cute";
import { Arrivals } from "@/lib/arrivals";
import { friendColor, type Friend } from "@/lib/live";
import { firstName, nameIn, type Room } from "@/lib/rooms";

export type RoomToast = { n: number; text: string; /** Whose face to show. */ who?: string; /** A first visit gets a warmer welcome. */ warm?: boolean; error?: boolean };

/** One small message at a time. A newer one takes its place. */
export function useToast() {
  const [toast, setToast] = useState<RoomToast | null>(null);
  const n = useRef(0);
  const show = useCallback((next: Omit<RoomToast, "n">) => setToast({ ...next, n: ++n.current }), []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), toast.warm ? 8000 : toast.error ? 7000 : 4500);
    return () => clearTimeout(timer);
  }, [toast]);
  return { toast, show, hide: useCallback(() => setToast(null), []) };
}

/** Says when friends come in. `busy` is someone who just changed something, which is all we know without the live channel. */
export function useArrivals(room: Room, me: string, here: readonly Friend[], up: boolean, busy: string | null, show: (toast: Omit<RoomToast, "n">) => void) {
  const [watch] = useState(() => new Arrivals(Date.now()));
  const known = useRef<string[]>(room.memberIds);
  useEffect(() => {
    const now = Date.now(), joined = room.memberIds.filter((id) => id !== me && !known.current.includes(id));
    known.current = room.memberIds;
    for (const id of joined) watch.joined(id, now);
    const present = here.map((f) => f.id);
    if (busy && !present.includes(busy)) present.push(busy);
    const came = watch.look(present.filter((id) => id !== me && room.memberIds.includes(id)), up, now);
    if (joined.length) show({ text: `${firstNames(room, joined)} joined the room!`, who: joined[0], warm: true });
    else if (came.length) show({ text: `${firstNames(room, came)} ${came.length === 1 ? "is" : "are"} here`, who: came[0] });
  }, [watch, room, me, here, up, busy, show]);
}
function firstNames(room: Room, ids: string[]) {
  const names = ids.map((id) => firstName(nameIn(room, id, "Someone")));
  return new Intl.ListFormat("en-GB").format(names.length > 3 ? [...names.slice(0, 2), `${names.length - 2} more`] : names);
}

export function RoomToastView({ toast, room, onHello }: { toast: RoomToast | null; room: Room; onHello: () => void }) {
  const face = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!toast?.warm) return;
    const timer = setTimeout(() => face.current && littleHearts(face.current, 7), 350);
    return () => clearTimeout(timer);
  }, [toast]);
  return (
    <div className="room-toast" role="status">
      {toast && (
        <p key={toast.n} data-warm={toast.warm || undefined} data-error={toast.error || undefined}>
          {toast.who && <span ref={face} className="toast-face" aria-hidden style={{ background: friendColor(room.memberIds, toast.who) }}>{[...nameIn(room, toast.who, "?")][0].toUpperCase()}</span>}
          <span>{toast.text}</span>
          {toast.warm && <button type="button" onClick={onHello}>Say hi</button>}
        </p>
      )}
    </div>
  );
}
