"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { BoardPreview } from "@/components/board-preview";
import { heartPop } from "@/components/cute";
import { Credit } from "@/components/picture";
import { accountsConnected } from "@/lib/firebase";
import type { Shared } from "@/lib/share";
import "./share.css";

/** What someone sees when they open a shared link. No account needed. */
export function SharedBoard({ token }: { token: string }) {
  const [found, setFound] = useState<Shared | null | undefined>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!accountsConnected) return setFound(null);
    let here = true;
    setFailed(false);
    import("@/lib/share-store").then((s) => s.openShared(token)).then((shared) => {
      if (!here) return;
      setFound(shared);
      if (shared) document.title = `${shared.board.name} · VOW`;
    }, () => here && setFailed(true));
    return () => { here = false; };
  }, [token, attempt]);

  if (failed) return <div className="shared-empty" role="alert"><h1>This didn’t load</h1><p>Check your connection and try again.</p><button type="button" className="primary" onClick={() => setAttempt((n) => n + 1)}>Try again</button></div>;
  if (found === undefined) return <p role="status" className="shared-empty">Opening the board…</p>;
  if (!found) return <div className="shared-empty"><h1>This board isn’t here</h1><p>The person who made it may have switched the link off.</p><Link href="/" className="button primary">See what VOW is</Link></div>;
  const { board, images, by } = found;
  const credited = [...new Map(Object.values(images).filter((i) => i.creator).map((i) => [i.creator, i])).values()];
  return (
    <>
      <header className="shared-top">
        <h1>{board.name}</h1>
        {by && <p>a little world by {by}</p>}
      </header>
      <div className="shared-sheet" style={{ ["--shape" as string]: board.width / board.height }} onDoubleClick={(e) => heartPop(e.clientX, e.clientY)}>
        <BoardPreview board={board} images={images} />
      </div>
      <div className="shared-next">
        <h2>So, what are you dreaming about?</h2>
        <Link href="/signup?next=/boards" className="button primary">Make your own board <ArrowRight size={16} aria-hidden /></Link>
      </div>
      {credited.length > 0 && <details className="shared-credits"><summary>Photo credits</summary>{credited.map((i) => <Credit key={i.id} image={i} />)}</details>}
    </>
  );
}
