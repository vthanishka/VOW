"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, ExternalLink, Share2 } from "lucide-react";
import { confetti } from "@/components/cute";
import { Dialog } from "@/components/dialog";
import { accountsConnected } from "@/lib/firebase";
import { UserError } from "@/lib/names";
import type { Link } from "@/lib/share-store";
import type { Board, Library } from "@/lib/types";
import { useAccount } from "@/lib/use-account";
import "./share.css";

const store = () => import("@/lib/share-store");
const wordsFor = (error: unknown) => {
  if (error instanceof UserError) return error.message;
  if ((error as { code?: string })?.code === "permission-denied") return "Share links aren’t switched on yet.";
  return "That didn’t work. Check your connection and try again.";
};

/** Makes a link that lets anyone look at a board, without an account and without changing it. */
export function ShareDialog({ board, images, onClose }: { board: Board; images: Library["images"]; onClose: () => void }) {
  const account = useAccount();
  const me = account.status === "signed-in" ? account : null;
  const [link, setLink] = useState<Link | null | undefined>();
  const [busy, setBusy] = useState("");
  const [said, setSaid] = useState({ text: "", error: false });
  const [copied, setCopied] = useState(false);
  const box = useRef<HTMLInputElement>(null);
  const id = me?.id;

  useEffect(() => {
    if (!id) return;
    let here = true;
    store().then((s) => s.myLinks(id)).then((all) => here && setLink(all.find((l) => l.boardId === board.id) ?? null), (error) => here && setSaid({ text: wordsFor(error), error: true }));
    return () => { here = false; };
  }, [id, board.id]);

  async function run(name: string, work: () => Promise<Link | null>, done: string) {
    setBusy(name);
    setSaid({ text: "", error: false });
    try {
      setLink(await work());
      setSaid({ text: done, error: false });
      return true;
    } catch (error) {
      setSaid({ text: wordsFor(error), error: true });
      return false;
    } finally {
      setBusy("");
    }
  }
  const address = link ? `${location.origin}/s/${link.token}` : "";
  const newer = link && Date.parse(board.updatedAt) > link.at;
  async function copy() {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      box.current?.select();
      setSaid({ text: "Press Ctrl+C, or hold the link, to copy it.", error: false });
    }
  }

  return (
    <Dialog title="Share this board" onClose={onClose}>
      <div className="share-window">
        {!accountsConnected || !me ? <p>Sharing needs an account, and accounts aren’t switched on yet.</p> : (
          <>
            <p>Anyone with the link can look at “{board.name}” and see your name. They don’t need an account, and they can’t change it.</p>
            {link === undefined && !said.error && <p role="status">One moment…</p>}
            {link === null && (
              <button type="button" className="primary" disabled={Boolean(busy)} onClick={() => void run("make", async () => (await store()).shareBoard(me, board, images), "Your link is ready.").then((ok) => ok && confetti())}>
                <Share2 size={16} aria-hidden /> {busy ? "Making your link…" : "Make a link"}
              </button>
            )}
            {link && (
              <>
                <div className="share-address">
                  <input ref={box} readOnly value={address} aria-label="Link to this board" onFocus={(e) => e.target.select()} />
                  <button type="button" className="primary" onClick={() => void copy()}>{copied ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />} {copied ? "Copied" : "Copy"}</button>
                </div>
                <div className="button-row">
                  {typeof navigator.share === "function" && <button type="button" onClick={() => void navigator.share({ title: board.name, url: address }).catch(() => {})}><Share2 size={16} aria-hidden /> Send to someone</button>}
                  <a className="button" href={`/s/${link.token}`} target="_blank" rel="noreferrer"><ExternalLink size={16} aria-hidden /> See it</a>
                  <button type="button" className="danger" disabled={Boolean(busy)} onClick={() => void run("stop", async () => { await (await store()).stopSharing(link.token); return null; }, "The link is off. Nobody can open it now.")}>{busy === "stop" ? "Switching off…" : "Stop sharing"}</button>
                </div>
                <p className="muted">{newer ? "You’ve changed the board since. The link still shows how it looked before." : "The link shows your board as it is now. Later changes stay private until you update it."}</p>
                {newer && <button type="button" disabled={Boolean(busy)} onClick={() => void run("update", async () => (await store()).shareBoard(me, board, images, link.token), "The link shows your newest version.")}>{busy === "update" ? "Updating…" : "Show my newest version"}</button>}
              </>
            )}
          </>
        )}
        <p role={said.error ? "alert" : "status"} className={said.error ? "error" : undefined}>{said.text}</p>
        <div className="actions"><button type="button" onClick={onClose}>Close</button></div>
      </div>
    </Dialog>
  );
}
