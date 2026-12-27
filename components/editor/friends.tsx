"use client";

import type Konva from "konva";
import { useEffect, useLayoutEffect, useRef, useSyncExternalStore, type RefObject } from "react";
import { arrived, friendColor, glide, type Friend, type LiveLink, type Spot } from "@/lib/live";
import type { BoardElement } from "@/lib/types";

const NOBODY: readonly Friend[] = [];
const never = () => () => {};
export const useFriends = (live: LiveLink | undefined) => useSyncExternalStore(live?.onFriends ?? never, live?.friends ?? (() => NOBODY), () => NOBODY);

const spotOf = ({ x, y, width, height, rotation }: Spot): Spot => ({ x, y, width, height, rotation });

/**
 * Draws what friends are dragging, as they drag it. Only the drawing moves: the
 * saved place arrives when they let go. Changes that jump, because a friend's
 * connection is slow or someone pressed undo, glide too.
 */
export function useFriendsMotion(layer: RefObject<Konva.Layer | null>, elements: BoardElement[], live: LiveLink | undefined, busy: RefObject<Set<string>>, onFrame: () => void) {
  const latest = useRef(elements);
  /** Where each thing is drawn right now. */
  const drawn = useRef(new Map<string, Spot>());
  const gliding = useRef(new Set<string>());
  const wake = useRef(() => {});

  // Before the browser paints, put anything that jumped back where it was, so it can glide from there.
  useLayoutEffect(() => {
    latest.current = elements;
    if (!live) return;
    const known = new Set<string>();
    for (const e of elements) {
      known.add(e.id);
      const was = drawn.current.get(e.id), to = spotOf(e);
      if (was && !busy.current.has(e.id) && !arrived(was, to)) {
        gliding.current.add(e.id);
        place(layer.current, e, was);
      } else if (!gliding.current.has(e.id)) drawn.current.set(e.id, to);
    }
    for (const id of drawn.current.keys()) if (!known.has(id)) { drawn.current.delete(id); gliding.current.delete(id); }
    wake.current();
  }, [elements, live, layer, busy]);

  useEffect(() => {
    if (!live) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0, before = 0;
    const step = (now: number) => {
      const ms = Math.min(64, before ? now - before : 16);
      before = now;
      const moving = new Map(live.friends().flatMap((f) => [...f.moving]));
      for (const id of moving.keys()) gliding.current.add(id);
      for (const id of [...gliding.current]) {
        const e = latest.current.find((item) => item.id === id);
        // Your own hand always wins.
        if (!e || busy.current.has(id)) { gliding.current.delete(id); continue; }
        const to = moving.get(id) ?? spotOf(e), from = drawn.current.get(id) ?? spotOf(e);
        const next = still || arrived(from, to) ? to : glide(from, to, ms);
        drawn.current.set(id, next);
        place(layer.current, e, next);
        if (!moving.has(id) && arrived(next, to)) {
          drawn.current.set(id, to);
          place(layer.current, e, to);
          gliding.current.delete(id);
        }
      }
      layer.current?.batchDraw();
      onFrame();
      frame = gliding.current.size ? requestAnimationFrame(step) : 0;
      if (!frame) before = 0;
    };
    wake.current = () => {
      if (!frame && (gliding.current.size || live.friends().some((f) => f.moving.size))) frame = requestAnimationFrame(step);
    };
    const stop = live.onFriends(() => wake.current());
    return () => { stop(); cancelAnimationFrame(frame); wake.current = () => {}; };
  }, [live, layer, busy, onFrame]);

  /** After your own drag, so the next change from outside starts from where you left it. */
  return (id: string, spot: Spot) => { drawn.current.set(id, spotOf(spot)); gliding.current.delete(id); };
}

function place(layer: Konva.Layer | null, e: BoardElement, at: Spot) {
  layer?.findOne(`#${e.id}`)?.setAttrs({
    x: at.x + at.width / 2, y: at.y + at.height / 2, rotation: at.rotation, scaleX: at.width / e.width, scaleY: at.height / e.height,
  });
}

/** Everyone else's pointer, with their name. */
export function FriendPointers({ live, view, memberIds }: { live: LiveLink; view: { x: number; y: number; scale: number }; memberIds: string[] }) {
  const friends = useFriends(live);
  return (
    <div className="friend-pointers" aria-hidden>
      {friends.map((f) => f.at && (
        <span key={f.id} className="friend-pointer" data-holding={f.moving.size > 0 || undefined}
          style={{ transform: `translate(${view.x + f.at.x * view.scale}px, ${view.y + f.at.y * view.scale}px)`}}>
          <svg width="22" height="22" viewBox="0 0 22 22"><path d="M3 2l15.500 7.200-6.700 2.100-3 6.500z" fill={friendColor(memberIds, f.id)} stroke="#fff" strokeWidth="1.600" strokeLinejoin="round" /></svg>
          <i style={{ background: friendColor(memberIds, f.id) }}>{f.name.split(" ")[0]}</i>
          {f.cheer && Date.now() - f.cheer.n < 6000 && <b key={f.cheer.n}>{f.cheer.emoji}</b>}
        </span>
      ))}
    </div>
  );
}
