"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { AccountGate, type SignedIn } from "@/components/account/account-gate";
import { Dialog } from "@/components/dialog";
import { Notice } from "@/components/library-gate";
import { PageTop } from "@/components/page-top";
import { Steps } from "./steps";
import { isRevealed, partnerOf, roomMessage, type Room } from "@/lib/rooms";
import { createRoom, watchRooms } from "@/lib/rooms-store";
import { useAccount } from "@/lib/use-account";
import { useLibrary } from "@/lib/use-library";
import { useTask } from "./use-task";
import "./rooms.css";

export function Rooms() {
  const { status } = useAccount();
  if (status === "signed-in") return <AccountGate>{(account) => <RoomList me={account} />}</AccountGate>;
  return (
    <>
      <PageTop title="Rooms" note={NOTE} />
      <Steps>
        {status === "unconfigured" ? <p>Accounts open soon. Rooms will need one.</p> : <p role="status">Loading…</p>}
      </Steps>
    </>
  );
}

const NOTE = "Two people, one big dream. Nothing is revealed until you’ve both said yes.";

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
      <PageTop title="Rooms" note={NOTE}><button type="button" className="primary" onClick={() => setCreating(true)}>Make a room</button></PageTop>
      {board && <p className="banner">Sharing from “{board.name}”. Make a room, or open one below. You’ll choose exactly which pieces to show.</p>}
      {problem ? <p role="alert" className="error">{problem}</p> : !rooms && <p role="status">Loading your rooms…</p>}
      {rooms?.length === 0 && (
        <Steps><p>No rooms yet. Got a bestie with big dreams?</p><button type="button" className="primary" onClick={() => setCreating(true)}>Make your first room</button></Steps>
      )}
      {rooms && rooms.length > 0 && (
        <div className="pane board-wall mat mat-blue">
          <ul className="room-list">
            {rooms.map((room) => {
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
        </div>
      )}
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
