"use client";

import { useEffect, useRef, useState } from "react";
import { Copy } from "lucide-react";
import { Dialog } from "@/components/dialog";
import { Notice } from "@/components/library-gate";
import { dayLabel } from "@/lib/dates";
import { count } from "@/lib/names";
import { MAX_MEMBERS, roomMessage, type Room } from "@/lib/rooms";
import { createInvite, revokeInvite, watchInvite, type Invite } from "@/lib/rooms-store";
import { useTask } from "./use-task";

/** One link for the whole group. It's made by itself the first time this opens. */
export function InviteDialog({ room, me, onClose }: { room: Room; me: { id: string; name: string }; onClose: () => void }) {
  const [invite, setInvite] = useState<Invite | null | undefined>();
  const [problem, setProblem] = useState("");
  const { working, notice, run } = useTask();
  const field = useRef<HTMLInputElement>(null);
  const asked = useRef(false);
  const places = MAX_MEMBERS - room.memberIds.length;
  useEffect(() => watchInvite(room.id, me.id, setInvite, (error) => setProblem(roomMessage(error))), [room.id, me.id]);
  useEffect(() => {
    if (invite) asked.current = true;
    if (invite !== null || asked.current || places < 1) return;
    asked.current = true;
    void run(() => createInvite(room, me));
  }, [invite, places, room, me, run]);

  async function copy() {
    if (!(await run(() => navigator.clipboard.writeText(field.current!.value), "Copied. Now drop it in the group chat."))) field.current?.select();
  }

  return (
    <Dialog title="Invite your friends" onClose={onClose}>
      {places < 1 ? <p>This room is full. It holds {MAX_MEMBERS} people.</p> : (
        <>
          <p>Send this link to your friends. It has room for {count(places, "more person", "more people")}, and whoever joins can see and change this board.</p>
          {problem && <p role="alert" className="error">{problem}</p>}
          {invite && (
            <>
              <div className="invite-link">
                <input ref={field} aria-label="Invitation link" readOnly value={`${location.origin}/rooms/join?invite=${invite.token}`} onFocus={(e) => e.target.select()} />
                <button type="button" className="primary" onClick={() => void copy()}><Copy size={16} aria-hidden /> Copy link</button>
              </div>
              <p className="muted">Works until {dayLabel(invite.expiresAt.toISOString())}. <button type="button" className="link-button" disabled={working} onClick={() => void run(() => revokeInvite(invite.token), "Cancelled. That link no longer works.")}>Cancel this link</button></p>
            </>
          )}
          {!invite && !problem && (working || !asked.current
            ? <p role="status">Making your link…</p>
            : <button type="button" className="primary" onClick={() => void run(() => createInvite(room, me))}>Make a new link</button>)}
        </>
      )}
      <Notice notice={notice} />
      <div className="actions"><button type="button" onClick={onClose}>Done</button></div>
    </Dialog>
  );
}
