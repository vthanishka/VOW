"use client";

import { useCallback, useMemo, useState } from "react";
import { X } from "lucide-react";
import { BoardPreview } from "@/components/board-preview";
import { elementLabel } from "@/lib/element-label";
import { lovedBy, mostLoved, type Hearts } from "@/lib/hearts";
import { friendColor } from "@/lib/live";
import { count } from "@/lib/names";
import { namesOf, type Room } from "@/lib/rooms";
import { setHeart, watchHearts } from "@/lib/rooms-store";
import type { BoardElement, ImageAsset } from "@/lib/types";
import { useWatch } from "./use-watch";

const NONE: Hearts = new Map();

/** Everyone's hearts, in one small list for each person. */
export function useHearts(room: Room, me: string, elements: BoardElement[], onProblem: (error: unknown) => void) {
  const [hearts, setHearts] = useState<Hearts>(NONE);
  // The board matters more than the hearts, so the room stays open without them.
  useWatch(useCallback((onError) => watchHearts(room.id, setHearts, onError), [room.id]));
  const loved = useMemo(() => lovedBy(hearts, room.memberIds), [hearts, room.memberIds]);
  const mine = hearts.get(me) ?? [];
  return {
    loved, isMine: (id: string) => mine.includes(id),
    love(id: string, on = !mine.includes(id)) {
      if (on !== mine.includes(id)) setHeart(room.id, me, id, on, mine, new Set(elements.map((e) => e.id))).catch(onProblem);
    },
  };
}

export const HeartShape = ({ size = 14 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 100 94" aria-hidden><path d="M50 88C18 62 6 46 6 29 6 15 17 6 29 6c9 0 17 5 21 13C54 11 62 6 71 6c12 0 23 9 23 23 0 17-12 33-44 59z" fill="currentColor" /></svg>
);

/** One item from the board, drawn small. */
export function ItemLook({ element: e, images }: { element: BoardElement; images: Record<string, ImageAsset> }) {
  const board = { id: e.id, workspaceId: "", name: "", createdAt: "", updatedAt: "", width: Math.max(1, e.width), height: Math.max(1, e.height), background: { color: "transparent", pattern: "plain" as const }, elements: [{ ...e, x: 0, y: 0, rotation: 0, hidden: false }] };
  return <span className="item-look" aria-hidden><BoardPreview board={board} images={images} /></span>;
}

export function LovedPanel({ room, elements, images, loved, onPick, onClose }: {
  room: Room; elements: BoardElement[]; images: Record<string, ImageAsset>; loved: ReadonlyMap<string, string[]>; onPick: (id: string) => void; onClose: () => void;
}) {
  const top = mostLoved(elements, loved);
  return (
    <aside className="chat loved" aria-label="Most loved" onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Escape") onClose(); }}>
      <header>
        <h2>Most loved</h2>
        <button type="button" className="icon-button" aria-label="Close most loved" autoFocus onClick={onClose}><X size={18} aria-hidden /></button>
      </header>
      {top.length === 0 ? <p className="card-empty"><strong>No hearts yet.</strong>Double-click a photo you love, or select anything and press the heart.</p> : (
        <ol className="item-rows">
          {top.map((e) => {
            const people = loved.get(e.id)!;
            return (
              <li key={e.id}>
                <button type="button" onClick={() => onPick(e.id)} aria-label={`${elementLabel(e, images)}. ${count(people.length, "heart")}, from ${namesOf(room, people)}. Show it`}>
                  <ItemLook element={e} images={images} />
                  <span className="item-words"><strong>{elementLabel(e, images)}</strong>
                    <span className="tiny-faces">{people.map((id) => <i key={id} title={room.names[id]} style={{ background: friendColor(room.memberIds, id) }}>{[...(room.names[id] ?? "?")][0].toUpperCase()}</i>)}</span></span>
                  <b><HeartShape size={17} /> {people.length}</b>
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </aside>
  );
}
