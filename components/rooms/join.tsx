"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { AccountGate, type SignedIn } from "@/components/account/account-gate";
import { Notice } from "@/components/library-gate";
import { roomMessage } from "@/lib/rooms";
import { amIn, joinRoom, openInvitation, type Invitation } from "@/lib/rooms-store";
import { useTask } from "./use-task";
import "./rooms.css";

export function JoinRoom() {
  return <><h1>Join a room</h1><AccountGate>{(account) => <Join me={account} />}</AccountGate></>;
}

function Join({ me }: { me: SignedIn }) {
  const router = useRouter();
  const token = useSearchParams().get("invite") ?? "";
  const [found, setFound] = useState<Invitation | null | undefined>();
  const [problem, setProblem] = useState("");
  const { working, notice, run } = useTask();

  const open = useCallback(() => {
    setProblem("");
    openInvitation(token).then(async (invitation) => {
      // Opening the link again just takes you back in.
      if (invitation && invitation.fromId !== me.id && (await amIn(invitation.roomId))) router.replace(`/rooms/${invitation.roomId}`);
      else setFound(invitation);
    }).catch((error) => setProblem(roomMessage(error)));
  }, [token, me.id, router]);
  useEffect(open, [open]);

  if (problem) return <div className="empty"><h2>The invitation couldn’t be opened</h2><p>{problem}</p><button type="button" onClick={open}>Try again</button></div>;
  if (found === undefined) return <p role="status">Opening your invitation…</p>;
  if (found === null) {
    return (
      <div className="empty">
        <h2>This invitation doesn’t work any more</h2>
        <p>Links last a week, and the person who made one can cancel it. Ask them for a new link, or check that you copied all of it.</p>
        <Link href="/rooms" className="button">Go to your rooms</Link>
      </div>
    );
  }
  if (found.fromId === me.id) {
    return (
      <div className="empty">
        <h2>This is your own invitation</h2>
        <p>Send the link to your friends. They open it from their own accounts, and they’re in.</p>
        <Link href={`/rooms/${found.roomId}`} className="button">Back to “{found.roomName}”</Link>
      </div>
    );
  }
  return (
    <div className="empty">
      <h2>{found.fromName} invited you to “{found.roomName}”</h2>
      <p>You’ll join as {me.name} and make one vision board together, live. Everyone in the room can see and change that board. Your own boards stay private.</p>
      <button type="button" className="primary" disabled={working}
        onClick={() => void run(async () => { await joinRoom(found, me); router.push(`/rooms/${found.roomId}`); })}>{working ? "Joining…" : "Join the room"}</button>
      <Notice notice={notice} />
    </div>
  );
}
