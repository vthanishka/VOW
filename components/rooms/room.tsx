"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Check, Pencil } from "lucide-react";
import { AccountGate, type SignedIn } from "@/components/account/account-gate";
import { Dialog } from "@/components/dialog";
import { Notice } from "@/components/library-gate";
import { isRevealed, partnerOf, roomMessage, type Piece, type Room } from "@/lib/rooms";
import { leaveRoom, renameRoom, takeBack, watchMyPieces, watchRoom } from "@/lib/rooms-store";
import { Choose } from "./choose";
import { Convergence } from "./convergence";
import { InvitePanel } from "./invite";
import { PieceCard } from "./piece";
import { useTask } from "./use-task";
import { PageTop } from "@/components/page-top";
import "./rooms.css";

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

  if (problem) {
    return (
      <>
        <h1>Room</h1>
        <div className="empty">
          <h2>This room can’t be opened</h2>
          <p>{problem}</p>
          <div className="button-row"><button type="button" onClick={() => setTries(tries + 1)}>Try again</button><Link href="/rooms" className="button">Your rooms</Link></div>
        </div>
      </>
    );
  }
  if (!room) return <><h1>Room</h1><p role="status">Opening the room…</p></>;
  return <OpenRoom room={room} me={me} />;
}

function OpenRoom({ room, me }: { room: Room; me: SignedIn }) {
  const router = useRouter();
  const startBoard = useSearchParams().get("board");
  const [dialog, setDialog] = useState<"rename" | "leave" | "take-back" | null>(null);
  const { working, notice, run } = useTask();
  const partnerId = partnerOf(room, me.id);
  const partner = partnerId && room.names[partnerId];
  const revealed = isRevealed(room);
  const mine = room.submitted[me.id];
  const close = () => setDialog(null);

  return (
    <>
      <nav aria-label="Breadcrumb" className="breadcrumbs"><Link href="/rooms">Rooms</Link><span aria-current="page">{room.name}</span></nav>
      <PageTop title={room.name}>
        <button type="button" className="icon-button rename-room" aria-label="Rename room" title="Rename" onClick={() => setDialog("rename")}><Pencil size={16} aria-hidden /></button>
        <ul className="people" aria-label="Who’s here">
          {[me.id, ...(partnerId ? [partnerId] : [])].map((id) => (
            <li key={id} data-ready={room.submitted[id] || undefined}>
              <strong>{room.names[id]}{id === me.id && " (you)"}</strong>
              <span>{room.submitted[id] ? <><Check size={15} aria-hidden /> Confirmed</> : "Still choosing"}</span>
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => setDialog("leave")}>{partner ? "Leave room" : "Delete room"}</button>
      </PageTop>
      <Notice notice={notice} />
      {!partner && room.leftName && <p className="banner">{room.leftName} left, and took what they shared with them. Your boards haven’t changed. You can invite someone else.</p>}

      <div className={!partner && !mine ? "room-start" : undefined}>
        {!partner && <InvitePanel room={room} me={me} />}
        {!mine && <Choose roomId={room.id} me={me.id} partner={partner} startBoard={startBoard} />}
      </div>
      {mine && !revealed && <Waiting room={room} me={me} partner={partner ?? "someone"} onTakeBack={() => setDialog("take-back")} />}
      {revealed && <Convergence room={room} me={me.id} partnerId={partnerId!} onTakeBack={() => setDialog("take-back")} />}

      {dialog === "rename" && (
        <Dialog title="Rename room" onClose={close}>
          <form onSubmit={(e) => { e.preventDefault(); const name = String(new FormData(e.currentTarget).get("name")); void run(() => renameRoom(room.id, name)).then((done) => done && close()); }}>
            <label htmlFor="room-name">Name</label>
            <input id="room-name" name="name" autoFocus autoComplete="off" maxLength={60} defaultValue={room.name} />
            <Notice notice={notice} />
            <div className="actions"><button type="button" onClick={close}>Cancel</button><button type="submit" className="primary" disabled={working}>Save</button></div>
          </form>
        </Dialog>
      )}
      {dialog === "leave" && (
        <Dialog title={partner ? `Leave “${room.name}”?` : `Delete “${room.name}”?`} onClose={close}>
          <p>{partner
            ? `Everything you shared here is deleted, including your part of the Shared Sheet and the links between you. ${partner} keeps the room. Your boards don’t change.`
            : "You’re the only one here, so the room and everything in it is deleted. Your boards don’t change."}</p>
          <Notice notice={notice} />
          <div className="actions">
            <button type="button" onClick={close}>Stay</button>
            <button type="button" className="danger" disabled={working} onClick={() => void run(async () => { await leaveRoom(room, me.id, revealed); router.push("/rooms"); })}>{partner ? "Leave room" : "Delete room"}</button>
          </div>
        </Dialog>
      )}
      {dialog === "take-back" && (
        <Dialog title="Take back what you shared?" onClose={close}>
          <p>Your pieces, what you added to the Shared Sheet and the links between you are deleted from the room. You can choose again afterwards.</p>
          <Notice notice={notice} />
          <div className="actions">
            <button type="button" onClick={close}>Cancel</button>
            <button type="button" className="danger" disabled={working} onClick={() => void run(() => takeBack(room, me.id, revealed), "Taken back. Only you can see your boards.").then((done) => done && close())}>Take it back</button>
          </div>
        </Dialog>
      )}
    </>
  );
}

function Waiting({ room, me, partner, onTakeBack }: { room: Room; me: SignedIn; partner: string; onTakeBack: () => void }) {
  const [pieces, setPieces] = useState<Piece[]>([]);
  useEffect(() => watchMyPieces(room.id, me.id, setPieces, () => {}), [room.id, me.id]);
  return (
    <section className="waiting" aria-labelledby="waiting-title">
      <h2 id="waiting-title">You’re ready. Now for {partner}.</h2>
      <p role="status">They can see that you’ve confirmed, but not what or how much. This page changes by itself as soon as they confirm.</p>
      <div className="pieces">{pieces.map((p) => <PieceCard key={p.id} piece={p} owner="Only you can see this" />)}</div>
      <button type="button" onClick={onTakeBack}>Take it back and choose again</button>
    </section>
  );
}
