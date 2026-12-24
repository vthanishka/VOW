"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { AccountGate, type SignedIn } from "@/components/account/account-gate";
import { Dialog } from "@/components/dialog";
import { Empty, Notice } from "@/components/library-gate";
import { isRevealed, partnerOf, roomMessage, type Room } from "@/lib/rooms";
import { createRoom, watchRooms } from "@/lib/rooms-store";
import { useLibrary } from "@/lib/use-library";
import { useTask } from "./use-task";
import "./rooms.css";

export function Rooms() {
  return <AccountGate>{(account) => <RoomList me={account} />}</AccountGate>;
}

/** Where a room has got to, in a few words. */
export function roomStatus(room: Room, me: string): string {
  const partner = partnerOf(room, me);
  if (!partner) return room.leftName ? `${room.leftName} left` : "Waiting for someone to join";
  if (isRevealed(room)) return "Revealed";
  if (room.submitted[me]) return `Waiting for ${room.names[partner]}`;
  return room.submitted[partner] ? `${room.names[partner]} is ready. Your turn` : "Choosing what to share";
}

function RoomList({ me }: { me: SignedIn }) {
  const router = useRouter();
  const [rooms, setRooms] = useState<Room[] | null>(null);
  const [problem, setProblem] = useState("");
  const [creating, setCreating] = useState(false);
  const { working, notice, run } = useTask();
  const boardId = useSearchParams().get("board");
  const library = useLibrary();
  const board = library.status === "ready" ? library.library.boards.find((b) => b.id === boardId) : undefined;
  const to = (id: string) => `/rooms/${id}${board ? `?board=${board.id}` : ""}`;

  useEffect(() => watchRooms(me.id, (found) => { setRooms(found); setProblem(""); }, (error) => setProblem(roomMessage(error))), [me.id]);

  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get("name"));
    void run(async () => router.push(to(await createRoom(me, name))));
  }

  return (
    <>
      {board && <p className="banner">Sharing from “{board.name}”. Make a room, or open one below. You’ll choose exactly which pieces to show.</p>}
      <button type="button" className="primary" onClick={() => setCreating(true)}>Make a room</button>
      {problem ? <p role="alert" className="error">{problem}</p> : !rooms && <p role="status">Loading your rooms…</p>}
      {rooms?.length === 0 && (
        <Empty title="No rooms yet">Make one, then send the link to someone whose dreams you’d like to see beside yours.</Empty>
      )}
      <ul className="room-list">
        {rooms?.map((room) => {
          const partner = partnerOf(room, me.id);
          return (
            <li key={room.id}>
              <Link href={to(room.id)}>
                <strong>{room.name}</strong>
                <span>{partner ? `You and ${room.names[partner]}` : "Just you so far"}</span>
                <span className="muted">{roomStatus(room, me.id)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      <section className="room-steps" aria-labelledby="steps-title">
        <h2 id="steps-title">How a room works</h2>
        <ol>
          <li><strong>Invite one person</strong>They open your link and log in. A link works once, for a week, and you can cancel it.</li>
          <li><strong>Each choose your pieces</strong>Pick from your own boards and say what each piece means to you. Your choices stay in your browser until you confirm.</li>
          <li><strong>Bring them together</strong>When you’ve both confirmed, both sides appear at once. Then make something new on a Shared Sheet.</li>
        </ol>
        <p className="muted">Your original boards never change, and nobody in a room can see them.</p>
      </section>
      {creating && (
        <Dialog title="Make a room" onClose={() => setCreating(false)}>
          <form onSubmit={create}>
            <label htmlFor="room-name">Name, if you’d like one</label>
            <input id="room-name" name="name" autoFocus autoComplete="off" maxLength={60} placeholder="Our room" />
            <Notice notice={notice} />
            <div className="actions">
              <button type="button" onClick={() => setCreating(false)}>Cancel</button>
              <button type="submit" className="primary" disabled={working}>{working ? "Making it…" : "Make room"}</button>
            </div>
          </form>
        </Dialog>
      )}
    </>
  );
}
