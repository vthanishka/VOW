"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AccountGate, type SignedIn } from "@/components/account/account-gate";
import { beenInRoom } from "@/components/account/first-steps";
import { LibraryGate } from "@/components/library-gate";
import { roomMessage, type Room } from "@/lib/rooms";
import { watchRoom } from "@/lib/rooms-store";
import "./rooms.css";

// The canvas library only works in a browser.
const LiveRoom = dynamic(() => import("./live-room"), { ssr: false, loading: () => <Opening /> });

export function RoomPage({ id }: { id: string }) {
  return <AccountGate>{(account) => <Loaded key={id} id={id} me={account} />}</AccountGate>;
}

function Loaded({ id, me }: { id: string; me: SignedIn }) {
  const [room, setRoom] = useState<Room | null>(null);
  const [problem, setProblem] = useState("");
  const [tries, setTries] = useState(0);
  useEffect(() => {
    setProblem("");
    return watchRoom(id, (next) => { setRoom(next); setProblem(""); }, (error) => setProblem(roomMessage(error)));
  }, [id, tries]);

  const withFriends = (room?.memberIds.length ?? 0) > 1;
  useEffect(() => { if (withFriends) beenInRoom(me.id); }, [withFriends, me.id]);

  if (problem) return <Closed problem={problem} onRetry={() => setTries(tries + 1)} />;
  if (!room) return <Opening />;
  return <LibraryGate title="Room">{(library) => <LiveRoom key={tries} room={room} me={me} library={library} onProblem={setProblem} />}</LibraryGate>;
}

const Opening = () => <><h1 className="visually-hidden">Room</h1><p role="status" className="editor-loading">Opening the room…</p></>;

function Closed({ problem, onRetry }: { problem: string; onRetry: () => void }) {
  return (
    <>
      <h1>Room</h1>
      <div className="empty">
        <h2>This room can’t be opened</h2>
        <p>{problem}</p>
        <div className="button-row"><button type="button" onClick={onRetry}>Try again</button><Link href="/rooms" className="button">Your rooms</Link></div>
      </div>
    </>
  );
}
