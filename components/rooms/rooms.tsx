"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { AccountGate, type SignedIn } from "@/components/account/account-gate";
import { BoardPreview } from "@/components/board-preview";
import { PageTop } from "@/components/page-top";
import { namesOf, othersIn, roomMessage, type Room } from "@/lib/rooms";
import { readBoard, watchRooms } from "@/lib/rooms-store";
import type { Board, Library } from "@/lib/types";
import { useAccount } from "@/lib/use-account";
import { MakeRoom } from "./make-room";
import { Steps } from "./steps";
import "./rooms.css";

export function Rooms() {
  const { status } = useAccount();
  if (status === "signed-in") return <AccountGate>{(account) => <RoomList me={account} />}</AccountGate>;
  return (
    <>
      <PageTop title="Rooms" />
      <Steps>
        {status === "unconfigured" ? <p>Accounts open soon. Rooms will need one.</p> : <p role="status">Loading…</p>}
      </Steps>
    </>
  );
}

function RoomList({ me }: { me: SignedIn }) {
  const router = useRouter();
  const [rooms, setRooms] = useState<Room[] | null>(null);
  const [problem, setProblem] = useState("");
  const boardId = useSearchParams().get("board");
  // Coming from one of your boards means you want to make it with friends.
  const [creating, setCreating] = useState(Boolean(boardId));

  useEffect(() => watchRooms(me.id, (found) => { setRooms(found); setProblem(""); }, (error) => setProblem(roomMessage(error))), [me.id]);

  function close() {
    setCreating(false);
    if (boardId) router.replace("/rooms");
  }

  return (
    <>
      <PageTop title="Rooms" note={rooms?.length ? "One board, all your friends, at the same time." : undefined}>{rooms && rooms.length > 0 && <button type="button" className="primary" onClick={() => setCreating(true)}>Make a room</button>}</PageTop>
      {problem ? <p role="alert" className="error">{problem}</p> : !rooms && <p role="status">Loading your rooms…</p>}
      {rooms?.length === 0 && <Steps><button type="button" className="primary" onClick={() => setCreating(true)}>Make your first room</button></Steps>}
      {rooms && rooms.length > 0 && (
        <div className="pane board-wall mat mat-blue">
          <ul className="room-list">{rooms.map((room) => <RoomCard key={room.id} room={room} me={me.id} />)}</ul>
        </div>
      )}
      {creating && <MakeRoom me={me} startWith={boardId} onClose={close} />}
    </>
  );
}

/** A room, with a picture of its board as it is right now. */
function RoomCard({ room, me }: { room: Room; me: string }) {
  const [look, setLook] = useState<{ board: Board; images: Library["images"] } | null>(null);
  const { id, name } = room;
  useEffect(() => {
    let current = true;
    readBoard(id).then(({ page, elements, images }) => {
      if (current) setLook({ board: { id, name, workspaceId: "", createdAt: "", updatedAt: "", ...page, elements }, images });
    }, () => {}); // The card works without its picture.
    return () => { current = false; };
  }, [id, name]);
  const others = othersIn(room, me);
  return (
    <li>
      <Link href={`/rooms/${id}`}>
        <span className="room-look">{look && <BoardPreview {...look} />}</span>
        <strong>{name}</strong>
        <span className="muted">{others.length ? `With ${namesOf(room, others)}` : room.leftName ? `${room.leftName} left. Just you now` : "Just you so far"}</span>
      </Link>
    </li>
  );
}
