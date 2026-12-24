"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ElementPicture } from "@/components/board-preview";
import { Dialog } from "@/components/dialog";
import { Notice } from "@/components/library-gate";
import { linkId, linkState, MAX_MEANING, roomMessage, suggestLinks, type Link, type LinkKind, type Piece, type Room, type SheetItem } from "@/lib/rooms";
import { addToSheet, answerLink, changeMeaning, saveLink, unshare, watchLinks, watchPieces, watchSheet } from "@/lib/rooms-store";
import { imagesOf, PieceCard, pieceLabel } from "./piece";
import { SharedSheet } from "./shared-sheet";
import { useTask } from "./use-task";

type Pair = Pick<Link, "id" | "kind" | "pieceIds" | "note">;
const TABS = [["links", "Where you meet"], ["pieces", "Both worlds"], ["sheet", "Shared Sheet"]] as const;

/** Everything after both people have confirmed. */
export function Convergence({ room, me, partnerId, onTakeBack }: { room: Room; me: string; partnerId: string; onTakeBack: () => void }) {
  const [pieces, setPieces] = useState<Piece[] | null>(null);
  const [links, setLinks] = useState<Link[] | null>(null);
  const [sheet, setSheet] = useState<SheetItem[]>([]);
  const [problem, setProblem] = useState("");
  const [met, setMet] = useState(false);
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("links");
  const seenKey = `vow:room-met:${room.id}:${partnerId}`;

  useEffect(() => setMet(localStorage.getItem(seenKey) === "1"), [seenKey]);
  useEffect(() => {
    // When someone takes their pieces back, access ends a moment before this page hears why.
    const failed = (error: unknown) => (error as { code?: string }).code !== "permission-denied" && setProblem(roomMessage(error));
    const stops = [watchPieces(room.id, setPieces, failed), watchLinks(room.id, setLinks, failed), watchSheet(room.id, setSheet, failed)];
    return () => stops.forEach((stop) => stop());
  }, [room.id]);

  if (problem) return <p role="alert" className="error">{problem}</p>;
  if (!pieces || !links) return <p role="status">Bringing everything in…</p>;
  const mine = pieces.filter((p) => p.ownerId === me), theirs = pieces.filter((p) => p.ownerId === partnerId);
  const partner = room.names[partnerId];

  return (
    <section className="convergence" aria-label="Convergence">
      <div className="meeting" data-met={met || undefined}>
        {[mine, theirs].map((side, i) => (
          <div key={i} className="world" aria-hidden>
            {(met || i === 0 ? side : theirs).slice(0, 4).map((p) => (
              <span key={p.id}>{met || i === 0 ? <ElementPicture element={p.element} images={imagesOf(p.element, p.image)} /> : <i />}</span>
            ))}
          </div>
        ))}
        {!met && (
          <div className="meeting-words">
            <h2>You’ve both said yes.</h2>
            <button type="button" className="primary" onClick={() => { setMet(true); try { localStorage.setItem(seenKey, "1"); } catch { /* It will ask again next time. */ } }}>Bring our worlds together</button>
          </div>
        )}
      </div>
      {met && (
        <>
          <nav className="view-tabs" aria-label="Parts of this room">
            {TABS.map(([id, label]) => <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}>{label}</button>)}
          </nav>
          {tab === "links" && <Links room={room} me={me} partner={partner} mine={mine} theirs={theirs} links={links} />}
          {tab === "pieces" && <Worlds room={room} me={me} partner={partner} mine={mine} theirs={theirs} links={links} sheet={sheet} onTakeBack={onTakeBack} />}
          {tab === "sheet" && <SharedSheet room={room} me={me} pieces={pieces} items={sheet} />}
        </>
      )}
    </section>
  );
}

type Sides = { room: Room; me: string; partner: string; mine: Piece[]; theirs: Piece[]; links: Link[] };

function Links({ room, me, partner, mine, theirs, links }: Sides) {
  const [editing, setEditing] = useState<Pair | "new" | null>(null);
  const { working, notice, run } = useTask();
  const byId = useMemo(() => new Map([...mine, ...theirs].map((p) => [p.id, p])), [mine, theirs]);
  const whole = links.filter((l) => l.pieceIds.every((id) => byId.has(id)));
  const known = new Set(links.map((l) => l.id));
  const suggestions = suggestLinks([...mine, ...theirs]).filter((s) => !known.has(s.id));
  const agreed = whole.filter((l) => linkState(l, room) === "agreed"), aside = whole.filter((l) => linkState(l, room) === "aside");
  const waiting = whole.filter((l) => linkState(l, room) === "waiting");

  const pair = (l: Pair, children: React.ReactNode) => {
    const [a, b] = l.pieceIds.map((id) => byId.get(id)!).sort((x) => (x.ownerId === me ? -1 : 1));
    return (
      <li key={l.id} className="link-card" data-kind={l.kind}>
        <div className="link-pieces"><PieceCard piece={a} owner="You" /><PieceCard piece={b} owner={partner} /></div>
        <p className="link-note"><span>{l.kind === "contrast" ? "A contrast" : "A connection"}</span>{l.note}</p>
        {children}
      </li>
    );
  };
  const answer = (l: Pair, yes: boolean) => run(() => answerLink(room.id, l, me, yes), yes ? "You said yes." : "Set aside. It won’t be shown as something you share.");
  const reword = (l: Pair) => <button type="button" onClick={() => setEditing(l)}>Say it differently</button>;

  return (
    <div className="links">
      <Notice notice={notice} />
      {agreed.length > 0 && <><h2>You both see it</h2><ul className="link-list">{agreed.map((l) => pair(l, <div className="button-row">{reword(l)}<button type="button" disabled={working} onClick={() => void answer(l, false)}>Not any more</button></div>))}</ul></>}
      {suggestions.length + waiting.length > 0 && (
        <>
          <h2>Is there something here?</h2>
          <p>VOW only compares the words and photos you both chose to show. What they mean is up to you two.</p>
          <ul className="link-list">
            {waiting.map((l) => pair(l, l.answers[me]
              ? <p className="muted">You said yes. Waiting for {partner}.</p>
              : <><p>{partner} sees this. Do you?</p><div className="button-row"><button type="button" className="primary" disabled={working} onClick={() => void answer(l, true)}>Yes, me too</button><button type="button" disabled={working} onClick={() => void answer(l, false)}>Not really</button>{reword(l)}</div></>))}
            {suggestions.map((s) => pair(s, <div className="button-row"><button type="button" className="primary" disabled={working} onClick={() => void answer(s, true)}>Yes, that’s true</button><button type="button" disabled={working} onClick={() => void answer(s, false)}>Not really</button>{reword(s)}</div>))}
          </ul>
        </>
      )}
      {agreed.length + suggestions.length + waiting.length === 0 && (
        <div className="empty"><h2>Nothing obvious links these</h2><p>That’s fine, and it doesn’t say anything about the two of you. Look through both worlds together, and link two pieces yourselves if something strikes you.</p></div>
      )}
      <button type="button" disabled={!mine.length || !theirs.length} onClick={() => setEditing("new")}>Link two pieces yourselves</button>
      {aside.length > 0 && <details className="aside"><summary>Set aside ({aside.length})</summary><ul className="link-list">{aside.map((l) => pair(l, l.answers[me] === false ? <button type="button" disabled={working} onClick={() => void answer(l, true)}>Bring it back</button> : <p className="muted">{partner} doesn’t see this one.</p>))}</ul></details>}
      {editing && <LinkDialog roomId={room.id} me={me} partner={partner} mine={mine} theirs={theirs} start={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function LinkDialog({ roomId, me, partner, mine, theirs, start, onClose }: { roomId: string; me: string; partner: string; mine: Piece[]; theirs: Piece[]; start: Pair | null; onClose: () => void }) {
  const { working, notice, run } = useTask();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const ids: [string, string] = start?.pieceIds ?? [String(form.get("mine")), String(form.get("theirs"))];
    if (await run(() => saveLink(roomId, { id: linkId(...ids), pieceIds: ids, kind: form.get("kind") as LinkKind, note: String(form.get("note")) }, me))) onClose();
  }
  const pick = (name: string, label: string, from: Piece[]) => (
    <label>{label}<select name={name}>{from.map((p) => <option key={p.id} value={p.id}>{pieceLabel(p)}{p.meaning && `: ${p.meaning.slice(0, 40)}`}</option>)}</select></label>
  );
  return (
    <Dialog title={start ? "Say it differently" : "Link two pieces"} onClose={onClose}>
      <form onSubmit={submit} className="link-form">
        {!start && <>{pick("mine", "Yours", mine)}{pick("theirs", `${partner}’s`, theirs)}</>}
        <fieldset>
          <legend>What is it?</legend>
          <label className="check"><input type="radio" name="kind" value="connection" defaultChecked={start?.kind !== "contrast"} /> Something you share</label>
          <label className="check"><input type="radio" name="kind" value="contrast" defaultChecked={start?.kind === "contrast"} /> Something that’s different, and matters</label>
        </fieldset>
        <label>In your words<textarea name="note" rows={3} maxLength={300} defaultValue={start?.note} /></label>
        <p className="muted">{partner} will be asked whether they see it too.</p>
        <Notice notice={notice} />
        <div className="actions"><button type="button" onClick={onClose}>Cancel</button><button type="submit" className="primary" disabled={working}>Save</button></div>
      </form>
    </Dialog>
  );
}

function Worlds({ room, me, partner, mine, theirs, links, sheet, onTakeBack }: Sides & { sheet: SheetItem[]; onTakeBack: () => void }) {
  const [editing, setEditing] = useState<Piece | null>(null);
  const [removing, setRemoving] = useState<Piece | null>(null);
  const { working, notice, run } = useTask();
  const toSheet = (p: Piece) => (
    <button type="button" aria-label={`Add ${pieceLabel(p)} to the Shared Sheet`} disabled={working}
      onClick={() => void run(() => addToSheet(room.id, me, { pieceId: p.id, text: "", color: "#ffffff", x: 20 + Math.random() * 50, y: 20 + Math.random() * 40, width: 22, rotation: Math.round(Math.random() * 8 - 4), z: Date.now() }), "Added to the Shared Sheet.")}>Add to sheet</button>
  );
  return (
    <div className="worlds">
      <Notice notice={notice} />
      <div className="worlds-sides">
        <section aria-labelledby="mine-title">
          <h2 id="mine-title">Yours</h2>
          <div className="pieces">{mine.map((p) => (
            <PieceCard key={p.id} piece={p} owner="You">
              <span className="button-row">{toSheet(p)}<button type="button" onClick={() => setEditing(p)}>Edit words</button><button type="button" onClick={() => setRemoving(p)}>Stop sharing</button></span>
            </PieceCard>
          ))}</div>
          {mine.length === 0 && <p>You aren’t sharing anything now.</p>}
          <button type="button" onClick={onTakeBack}>Take everything back</button>
        </section>
        <section aria-labelledby="theirs-title">
          <h2 id="theirs-title">{partner}’s</h2>
          <div className="pieces">{theirs.map((p) => <PieceCard key={p.id} piece={p} owner={partner}><span className="button-row">{toSheet(p)}</span></PieceCard>)}</div>
          {theirs.length === 0 && <p>{partner} isn’t sharing anything now.</p>}
        </section>
      </div>
      {editing && (
        <Dialog title="What it means to you" onClose={() => setEditing(null)}>
          <form onSubmit={(e) => { e.preventDefault(); const words = String(new FormData(e.currentTarget).get("meaning")); void run(() => changeMeaning(room.id, editing.id, words), "Changed your words.").then((done) => done && setEditing(null)); }}>
            <label>Your words<textarea name="meaning" rows={4} maxLength={MAX_MEANING} defaultValue={editing.meaning} /></label>
            <Notice notice={notice} />
            <div className="actions"><button type="button" onClick={() => setEditing(null)}>Cancel</button><button type="submit" className="primary" disabled={working}>Save</button></div>
          </form>
        </Dialog>
      )}
      {removing && (
        <Dialog title="Stop sharing this?" onClose={() => setRemoving(null)}>
          <p>It leaves the room, along with any links to it and its place on the Shared Sheet. Your board doesn’t change.</p>
          <Notice notice={notice} />
          <div className="actions"><button type="button" onClick={() => setRemoving(null)}>Cancel</button><button type="button" className="danger" disabled={working} onClick={() => void run(() => unshare(room.id, removing.id, links, sheet), "Not shared any more.").then((done) => done && setRemoving(null))}>Stop sharing</button></div>
        </Dialog>
      )}
    </div>
  );
}
