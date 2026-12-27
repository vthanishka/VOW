"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Ellipsis, SmilePlus, UserPlus } from "lucide-react";
import type { SignedIn } from "@/components/account/account-gate";
import { Dialog } from "@/components/dialog";
import { EditorScreen } from "@/components/editor/board-editor";
import { useFriends } from "@/components/editor/friends";
import { Notice } from "@/components/library-gate";
import { Menu } from "@/components/menu";
import { keepBoard } from "@/lib/boards";
import { CHEERS, friendColor } from "@/lib/live";
import { UserError } from "@/lib/names";
import { MAX_MEMBERS, namesOf, othersIn, roomMessage, type Room } from "@/lib/rooms";
import { keepPhotos, leaveRoom, renameRoom } from "@/lib/rooms-store";
import type { Board, Library } from "@/lib/types";
import { changeLibrary } from "@/lib/use-library";
import { ChatButton, ChatPanel, useChat } from "./chat";
import { InviteDialog } from "./invite";
import { useSharedBoard } from "./use-shared-board";
import { useTask } from "./use-task";

/** A room is one vision board that everyone in it makes together, live. */
export default function LiveRoom({ room, me, library, onProblem }: { room: Room; me: SignedIn; library: Library; onProblem: (problem: string) => void }) {
  const router = useRouter();
    const [dialog, setDialog] = useState<"invite" | "rename" | "leave" | "copied" | null>(null);
  const { working, notice, run } = useTask();
  const [copying, setCopying] = useState("");
  const others = othersIn(room, me.id), alone = others.length === 0;
  const live = useSharedBoard(room.id, me.id, me.name, alone);
  const here = useFriends(live.link);
  const chat = useChat(room, me.id);
  const isHere = (id: string) => id === me.id || here.some((f) => f.id === id);
  // Whoever has been here longest invites, so nobody is surprised by who turns up.
  const canInvite = room.memberIds[0] === me.id && room.memberIds.length < MAX_MEMBERS;
  const close = () => setDialog(null);
  const { closed, page } = live;
  useEffect(() => {
    if (closed) onProblem(roomMessage(closed));
  }, [closed, onProblem]);

  const board = useMemo<Board>(() => ({
    id: room.id, workspaceId: library.activeId, name: room.name, width: page.width, height: page.height, background: page.background, createdAt: "", updatedAt: "", elements: [],
  }), [room.id, room.name, library.activeId, page]);

  if (live.live === null) return <><h1 className="visually-hidden">Room</h1><p role="status" className="editor-loading">Opening the board…</p></>;

  async function keepCopy() {
    setDialog("copied");
    setCopying("Saving a copy…");
    try {
      const used = new Set(live.elements.flatMap((e) => (e.type === "image" ? [e.imageId] : [])));
      const kept = await keepPhotos(Object.values(live.images).filter((i) => used.has(i.id)));
      const elements = live.elements.map((e) => (e.type === "image" && kept[e.imageId] ? { ...e, imageId: kept[e.imageId].id } : e));
      const error = changeLibrary((l) => keepBoard(l, room.name, { ...page, background: live.background }, elements, Object.values(kept)));
      if (error) throw new UserError(error);
      setCopying("Saved to your boards. Changing your copy won’t change this room.");
    } catch (error) {
      setCopying(roomMessage(error));
    }
  }

  const status = live.problem ? live.problem
    : !live.live ? "You’re offline. Your changes go out when you’re back"
    : live.busy ? `${room.names[live.busy] ?? "Someone"} is adding to it…`
    : live.status === "saving" ? "Sending…"
    : alone ? (room.leftName ? `${room.leftName} left. What they added is still here` : "Just you so far")
    : here.length ? `Live with ${namesOf(room, here.map((f) => f.id))}` : live.link?.up() ? "Nobody else is here right now" : "Shared with everyone here";

  return (
    <EditorScreen board={board} library={library} editor={live} status={status} live={live.link} memberIds={room.memberIds}
      start={<>
        <Link href="/rooms" className="icon-button" aria-label="All rooms" title="All rooms"><ArrowLeft size={18} aria-hidden /></Link>
        <h1>{room.name}</h1>
        <ul className="room-faces" data-live={live.link?.up() || undefined} aria-label="Who’s in this room">
          {room.memberIds.map((id) => {
            const name = room.names[id] ?? "Someone";
            const now = isHere(id) || live.busy === id;
            return <li key={id} data-busy={live.busy === id || undefined} data-here={now || undefined} title={id === me.id ? `${name} (you)` : now ? `${name} is here` : name} style={{ background: friendColor(room.memberIds, id) }}><span aria-hidden>{[...name][0].toUpperCase()}</span><span className="visually-hidden">{name}{id === me.id ? " (you)" : now && " is here"}</span></li>;
          })}
        </ul>
      </>}
      actions={<>
        <ChatButton chat={chat} />
        {here.length > 0 && (
          <Menu label="Send a reaction" className="cheer-menu" button={<SmilePlus size={18} aria-hidden />}>
            {CHEERS.map((emoji) => <button key={emoji} type="button" aria-label={`Send ${emoji}`} onClick={() => live.link?.cheer(emoji)}>{emoji}</button>)}
          </Menu>
        )}
        {canInvite && <button type="button" className={alone ? "primary share-link" : "share-link"} onClick={() => setDialog("invite")}><UserPlus size={16} aria-hidden /> Invite friends</button>}
        <Menu label="Room options" className="room-menu" button={<Ellipsis size={18} aria-hidden />}>
          {canInvite && <button type="button" onClick={() => setDialog("invite")}>Invite friends</button>}
          <button type="button" onClick={() => setDialog("rename")}>Rename room</button>
          <button type="button" onClick={() => void keepCopy()}>Save a copy to my boards</button>
          <button type="button" onClick={() => setDialog("leave")}>{alone ? "Delete room" : "Leave room"}</button>
        </Menu>
      </>}>
      {chat.open && <ChatPanel chat={chat} room={room} me={me} link={live.link} />}
      {dialog === "invite" && <InviteDialog room={room} me={me} onClose={close} />}
      {dialog === "copied" && (
        <Dialog title="A copy for you" onClose={close}>
          <p role="status">{copying}</p>
          <div className="actions"><Link href="/boards?all" className="button">See my boards</Link><button type="button" className="primary" onClick={close}>Keep going</button></div>
        </Dialog>
      )}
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
        <Dialog title={alone ? `Delete “${room.name}”?` : `Leave “${room.name}”?`} onClose={close}>
          <p>{alone
            ? "You’re the only one here, so the room and its board are deleted for good. If you’d like to keep the board, save a copy first."
            : `The board stays with ${namesOf(room, others)}, including what you added. If you’d like to keep it too, save a copy first.`} Your own boards don’t change.</p>
          <Notice notice={notice} />
          <div className="actions">
            <button type="button" onClick={close}>Stay</button>
            <button type="button" className="danger" disabled={working} onClick={() => void run(async () => { await leaveRoom(room, me.id); router.push("/rooms"); })}>{alone ? "Delete room" : "Leave room"}</button>
          </div>
        </Dialog>
      )}
    </EditorScreen>
  );
}
