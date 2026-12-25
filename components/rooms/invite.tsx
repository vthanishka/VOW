"use client";

import { useEffect, useState } from "react";
import { Copy, Link2, X } from "lucide-react";
import { Notice } from "@/components/library-gate";
import { dayLabel } from "@/lib/dates";
import { count } from "@/lib/names";
import { MAX_MEMBERS, roomMessage, type Room } from "@/lib/rooms";
import { createInvite, revokeInvite, watchInvites, type Invite } from "@/lib/rooms-store";
import { useTask } from "./use-task";

/** One link for each friend. Each works once, so nobody can pass it on after it's used. */
export function InviteLinks({ room, me }: { room: Room; me: { id: string; name: string } }) {
  const [invites, setInvites] = useState<Invite[] | null>(null);
  const [problem, setProblem] = useState("");
  const { working, notice, run } = useTask();
  useEffect(() => watchInvites(room.id, me.id, setInvites, (error) => setProblem(roomMessage(error))), [room.id, me.id]);
  const places = MAX_MEMBERS - room.memberIds.length, left = places - (invites?.length ?? 0);

  async function copy(token: string, input: HTMLInputElement | null) {
    if (!(await run(() => navigator.clipboard.writeText(linkFor(token)), "Copied. Send it to one friend."))) input?.select();
  }

  return (
    <>
      <p>{places < 1 ? `This room is full. It holds ${MAX_MEMBERS} people.` : `Make a link for each friend, up to ${count(places, "more person", "more people")}. Each link lets one person in.`}</p>
      {problem && <p role="alert" className="error">{problem}</p>}
      {invites !== null && invites.length > 0 && (
        <ul className="invite-links">
          {invites.map((invite, i) => (
            <li key={invite.token}>
              <input id={`invite-${invite.token}`} aria-label={`Invitation link ${i + 1}, works until ${dayLabel(invite.expiresAt.toISOString())}`} readOnly value={linkFor(invite.token)} onFocus={(e) => e.target.select()} />
              <button type="button" className="primary" aria-label={`Copy link ${i + 1}`} onClick={() => void copy(invite.token, document.querySelector(`#invite-${invite.token}`))}><Copy size={16} aria-hidden /> Copy</button>
              <button type="button" className="icon-button" aria-label={`Cancel link ${i + 1}`} title="Cancel this link" disabled={working} onClick={() => void run(() => revokeInvite(invite.token), "Cancelled. That link no longer works.")}><X size={16} aria-hidden /></button>
            </li>
          ))}
        </ul>
      )}
      {invites && left > 0 && <button type="button" className={invites.length ? undefined : "primary"} disabled={working} onClick={() => void run(() => createInvite(room, me))}><Link2 size={16} aria-hidden /> {invites.length ? "Make another link" : "Make a link"}</button>}
      <Notice notice={notice} />
    </>
  );
}

const linkFor = (token: string) => `${location.origin}/rooms/join?invite=${token}`;
