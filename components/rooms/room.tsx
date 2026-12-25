"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Check, Pencil, UserPlus } from "lucide-react";
import { AccountGate, type SignedIn } from "@/components/account/account-gate";
import { ElementPicture } from "@/components/board-preview";
import { Dialog } from "@/components/dialog";
import { Notice } from "@/components/library-gate";
import { hasConfirmed, MAX_MEMBERS, namesOf, newTo, openTo, othersIn, roomMessage, sheetWaitsFor, type Piece, type Room } from "@/lib/rooms";
import { leaveRoom, renameRoom, showEveryone, takeBack, watchPieces, watchRoom } from "@/lib/rooms-store";
import { Choose } from "./choose";
import { Convergence } from "./convergence";
import { InviteLinks } from "./invite";
import { imagesOf, PieceCard } from "./piece";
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
  const [dialog, setDialog] = useState<"rename" | "leave" | "take-back" | "invite" | "show" | null>(null);
  const { working, notice, run } = useTask();
  const others = othersIn(room, me.id), alone = others.length === 0;
  const open = openTo(room, me.id), fresh = newTo(room, me.id);
  const mine = hasConfirmed(room, me.id);
  // Whoever has been here longest invites, so nobody is surprised by who turns up.
  const inviting = !alone && room.memberIds[0] === me.id && room.memberIds.length < MAX_MEMBERS;
  const close = () => setDialog(null);

  return (
    <>
      <nav aria-label="Breadcrumb" className="breadcrumbs"><Link href="/rooms">Rooms</Link><span aria-current="page">{room.name}</span></nav>
      <PageTop title={room.name}>
        <button type="button" className="icon-button rename-room" aria-label="Rename room" title="Rename" onClick={() => setDialog("rename")}><Pencil size={16} aria-hidden /></button>
        <ul className="people" aria-label="Who’s here">
          {[me.id, ...others].map((id) => (
            <li key={id} data-ready={hasConfirmed(room, id) || undefined}>
              <strong>{room.names[id]}{id === me.id && " (you)"}</strong>
              <span>{hasConfirmed(room, id) ? <><Check size={15} aria-hidden /> Confirmed</> : "Still choosing"}</span>
            </li>
          ))}
        </ul>
        {inviting && <button type="button" onClick={() => setDialog("invite")}><UserPlus size={16} aria-hidden /> Invite</button>}
        <button type="button" onClick={() => setDialog("leave")}>{!alone ? "Leave room" : "Delete room"}</button>
      </PageTop>
      <Notice notice={notice} />
      {alone && room.leftName && <p className="banner">{room.leftName} left, and took what they shared with them. Your boards haven’t changed. You can invite someone else.</p>}
      {fresh.length > 0 && (
        <p className="banner newcomer"><span><strong>{namesOf(room, fresh)} joined.</strong> They can’t see anything of yours.</span>
          <button type="button" className="primary" onClick={() => setDialog("show")}>Show them too</button></p>
      )}

      <div className={alone && !mine ? "room-start" : undefined}>
        {alone && <section className="invite" aria-labelledby="invite-title"><h2 id="invite-title">Invite your people</h2><InviteLinks room={room} me={me} /></section>}
        {!mine && <Choose room={room} me={me.id} startBoard={startBoard} />}
      </div>
      {mine && !open.length && <Waiting room={room} me={me.id} onTakeBack={() => setDialog("take-back")} />}
      {open.length > 0 && <Convergence room={room} me={me.id} others={open} onTakeBack={() => setDialog("take-back")} />}

      {dialog === "invite" && (
        <Dialog title="Invite someone else" onClose={close}>
          <InviteLinks room={room} me={me} />
          <p className="muted">They’ll see nothing of yours until you say yes to them too.</p>
          <div className="actions"><button type="button" onClick={close}>Done</button></div>
        </Dialog>
      )}
      {dialog === "show" && fresh.length > 0 && <ShowToo room={room} me={me.id} fresh={fresh} onClose={close} />}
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
        <Dialog title={!alone ? `Leave “${room.name}”?` : `Delete “${room.name}”?`} onClose={close}>
          <p>{!alone
            ? `Everything you shared here is deleted, including your part of the Shared Sheet and your links with other people. ${namesOf(room, others)} ${others.length > 1 ? "keep" : "keeps"} the room. Your boards don’t change.`
            : "You’re the only one here, so the room and everything in it is deleted. Your boards don’t change."}</p>
          <Notice notice={notice} />
          <div className="actions">
            <button type="button" onClick={close}>Stay</button>
            <button type="button" className="danger" disabled={working} onClick={() => void run(async () => { await leaveRoom(room, me.id); router.push("/rooms"); })}>{!alone ? "Leave room" : "Delete room"}</button>
          </div>
        </Dialog>
      )}
      {dialog === "take-back" && (
        <Dialog title="Take back what you shared?" onClose={close}>
          <p>Your pieces, what you added to the Shared Sheet and your links with other people are deleted from the room. You can choose again afterwards.</p>
          <Notice notice={notice} />
          <div className="actions">
            <button type="button" onClick={close}>Cancel</button>
            <button type="button" className="danger" disabled={working} onClick={() => void run(() => takeBack(room, me.id), "Taken back. Only you can see your boards.").then((done) => done && close())}>Take it back</button>
          </div>
        </Dialog>
      )}
    </>
  );
}

function useMyPieces(roomId: string, me: string) {
  const [pieces, setPieces] = useState<Piece[]>([]);
  useEffect(() => watchPieces(roomId, me, setPieces, () => {}), [roomId, me]);
  return pieces;
}

function Waiting({ room, me, onTakeBack }: { room: Room; me: string; onTakeBack: () => void }) {
  const pieces = useMyPieces(room.id, me);
  const others = othersIn(room, me);
  return (
    <section className="waiting" aria-labelledby="waiting-title">
      <h2 id="waiting-title">You’re ready. Now for {others.length ? namesOf(room, others) : "someone"}.</h2>
      <p role="status">They can see that you’ve confirmed, but not what or how much. This page changes by itself as soon as {others.length > 1 ? "one of them says yes to you" : "they say yes to you"}.</p>
      <div className="pieces">{pieces.map((p) => <PieceCard key={p.id} piece={p} owner="Only you can see this" />)}</div>
      <button type="button" onClick={onTakeBack}>Take it back and choose again</button>
    </section>
  );
}

/** Saying yes to someone who joined after you confirmed. */
function ShowToo({ room, me, fresh, onClose }: { room: Room; me: string; fresh: string[]; onClose: () => void }) {
  const pieces = useMyPieces(room.id, me);
  const { working, notice, run } = useTask();
  const who = namesOf(room, fresh), sheet = openTo(room, me).length > 0 && !sheetWaitsFor(room, me).length;
  return (
    <Dialog title={`Show these to ${who} too?`} onClose={onClose}>
      <ul className="confirm-list">
        {pieces.map((p) => <li key={p.id}><ElementPicture element={p.element} images={imagesOf(p.element, p.image)} /><span>{p.meaning || <em>No words added</em>}</span></li>)}
      </ul>
      <p>These open once you’ve each said yes.{sheet && " The Shared Sheet, and anything you wrote on it, opens to them once everyone who has confirmed has said yes to them."}</p>
      <Notice notice={notice} />
      <div className="actions">
        <button type="button" onClick={onClose}>Not now</button>
        <button type="button" className="primary" disabled={working} onClick={() => void run(() => showEveryone(room, me)).then((done) => done && onClose())}>Yes, show these</button>
      </div>
    </Dialog>
  );
}
