"use client";

import { useEffect, useState } from "react";
import { Copy, Link2 } from "lucide-react";
import { Notice } from "@/components/library-gate";
import { dayLabel } from "@/lib/dates";
import type { Room } from "@/lib/rooms";
import { createInvite, currentInvite, revokeInvites, type Invite } from "@/lib/rooms-store";
import { useTask } from "./use-task";

export function InvitePanel({ room, me }: { room: Room; me: { id: string; name: string } }) {
  const [invite, setInvite] = useState<Invite | null | undefined>();
  const { working, notice, run } = useTask();
  useEffect(() => {
    void run(async () => setInvite(await currentInvite(room.id, me.id)));
  }, [room.id, me.id, run]);
  const link = invite && `${location.origin}/rooms/join?invite=${invite.token}`;

  async function copy() {
    if (await run(() => navigator.clipboard.writeText(link!), "Copied. Send it to one person.")) return;
    document.querySelector<HTMLInputElement>("#invite-link")?.select();
  }

  return (
    <section className="invite" aria-labelledby="invite-title">
      <h2 id="invite-title">Invite one person</h2>
      {link ? (
        <>
          <p>Whoever opens this link first can join. It works once, until {dayLabel(invite.expiresAt.toISOString())}.</p>
          <div className="invite-row">
            <input id="invite-link" aria-label="Invitation link" readOnly value={link} onFocus={(e) => e.target.select()} />
            <button type="button" className="primary" onClick={() => void copy()}><Copy size={16} aria-hidden /> Copy link</button>
            <button type="button" disabled={working} onClick={() => void run(async () => { await revokeInvites(room.id, me.id); setInvite(null); }, "Cancelled. That link no longer works.")}>Cancel link</button>
          </div>
        </>
      ) : (
        <>
          <p>Make a private link and send it however you like. You can cancel it until they join.</p>
          <button type="button" className="primary" disabled={working} onClick={() => void run(async () => setInvite(await createInvite(room, me)))}><Link2 size={16} aria-hidden /> Make a link</button>
        </>
      )}
      <Notice notice={notice} />
    </section>
  );
}
