"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { AccountGate, type SignedIn } from "@/components/account/account-gate";
import { Notice } from "@/components/library-gate";
import { roomMessage } from "@/lib/rooms";
import { joinRoom, openInvitation, type Invitation } from "@/lib/rooms-store";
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
    openInvitation(token).then(setFound, (error) => setProblem(roomMessage(error)));
  }, [token]);
  useEffect(open, [open]);

  if (problem) return <div className="empty"><h2>The invitation couldn’t be opened</h2><p>{problem}</p><button type="button" onClick={open}>Try again</button></div>;
  if (found === undefined) return <p role="status">Opening your invitation…</p>;
  if (found === null) {
    return (
      <div className="empty">
        <h2>This invitation doesn’t work any more</h2>
        <p>Links work once and last a week, and the person who made one can cancel it. Ask them for a new link, or check that you copied all of it.</p>
        <Link href="/rooms" className="button">Go to your rooms</Link>
      </div>
    );
  }
  if (found.fromId === me.id) {
    return (
      <div className="empty">
        <h2>This is your own invitation</h2>
        <p>Send the link to the person you’d like to share with. They’ll need to open it from their own account.</p>
        <Link href={`/rooms/${found.roomId}`} className="button">Back to “{found.roomName}”</Link>
      </div>
    );
  }
  return (
    <div className="empty">
      <h2>{found.fromName} invited you to “{found.roomName}”</h2>
      <p>You’ll join as {me.name}. Joining shares only your name. You choose what else to show. You and each friend see each other’s pieces only once you’ve both said yes.</p>
      <button type="button" className="primary" disabled={working}
        onClick={() => void run(async () => { await joinRoom(found, me); router.push(`/rooms/${found.roomId}`); })}>{working ? "Joining…" : "Join the room"}</button>
      <Notice notice={notice} />
    </div>
  );
}
