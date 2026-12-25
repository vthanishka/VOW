"use client";

import { useCallback, useEffect, useMemo, useState, type CSSProperties, type FormEvent } from "react";
import { ElementPicture } from "@/components/board-preview";
import { Dialog } from "@/components/dialog";
import { Notice } from "@/components/library-gate";
import { linkId, linkState, MAX_MEANING, namesOf, roomMessage, sheetWaitsFor, suggestLinks, type Link, type LinkKind, type Piece, type Room, type SheetItem } from "@/lib/rooms";
import { addToSheet, answerLink, changeMeaning, saveLink, unshare, watchLinks, watchPieces, watchSheet } from "@/lib/rooms-store";
import { imagesOf, PieceCard, pieceLabel } from "./piece";
import { SharedSheet } from "./shared-sheet";
import { useTask } from "./use-task";

type Pair = Pick<Link, "id" | "between" | "kind" | "pieceIds" | "note">;
type Tab = "links" | "pieces" | "sheet";
type Lists<T> = Record<string, T[]>;

/** Everything between you and the people you've said yes to, and who have said yes to you. */
export function Convergence({ room, me, others, onTakeBack }: { room: Room; me: string; others: string[]; onTakeBack: () => void }) {
  const [pieces, setPieces] = useState<Lists<Piece>>({});
  const [links, setLinks] = useState<Lists<Link>>({});
  const [sheet, setSheet] = useState<SheetItem[]>([]);
  const [problem, setProblem] = useState("");
  const [met, setMet] = useState(false);
  const [tab, setTab] = useState<Tab>("links");
  const [chosen, setChosen] = useState(others[0]);
  const waitsFor = sheetWaitsFor(room, me), sheetOpen = waitsFor.length === 0;
  const everyone = others.join();

  // Bringing worlds together happens once. A friend who says yes later simply appears, and counts as met from then on.
  useEffect(() => {
    const keys = everyone.split(",").map((id) => `vow:room-met:${room.id}:${id}`);
    if (!met && !keys.some((key) => localStorage.getItem(key) === "1")) return;
    setMet(true);
    try {
      for (const key of keys) localStorage.setItem(key, "1");
    } catch {
      // It will ask again next time.
    }
  }, [room.id, everyone, met]);
  // When someone takes their pieces back, access ends a moment before this page hears why.
  const failed = useCallback((error: unknown) => { if ((error as { code?: string }).code !== "permission-denied") setProblem(roomMessage(error)); }, []);
  useEffect(() => {
    const ids = everyone.split(",");
    const stops = [
      ...[me, ...ids].map((id) => watchPieces(room.id, id, (list) => setPieces((all) => ({ ...all, [id]: list })), failed)),
      ...ids.map((id) => watchLinks(room.id, [me, id], (list) => setLinks((all) => ({ ...all, [id]: list })), failed)),
    ];
    return () => stops.forEach((stop) => stop());
  }, [room.id, me, everyone, failed]);
  useEffect(() => {
    if (sheetOpen) return watchSheet(room.id, setSheet, failed);
    setSheet([]);
  }, [room.id, sheetOpen, failed]);

  if (problem) return <p role="alert" className="error">{problem}</p>;
  const here = others.filter((id) => pieces[id] && links[id]);
  if (!pieces[me] || !here.length) return <p role="status">Bringing everything in…</p>;
  const mine = pieces[me], partner = here.includes(chosen) ? chosen : here[0];
  const allLinks = here.flatMap((id) => links[id]);
  const worlds = [me, ...here];
  const tabs: [Tab, string][] = [["links", "Where you meet"], ["pieces", here.length > 1 ? "All your worlds" : "Both worlds"], ["sheet", "Shared Sheet"]];

  return (
    <section className="convergence" aria-label="Convergence">
      <div className="meeting" data-met={met || undefined} data-group={worlds.length > 2 ? worlds.length : undefined} style={{ "--worlds": worlds.length } as CSSProperties}>
        {worlds.map((id, i) => (
          <div key={id} className="world" aria-hidden style={{ "--at": i - (worlds.length - 1) / 2 } as CSSProperties}>
            {met || i === 0
              ? pieces[id].slice(0, 4).map((p) => <span key={p.id}><ElementPicture element={p.element} images={imagesOf(p.element, p.image)} /></span>)
              : <i />}
          </div>
        ))}
        {!met && (
          <div className="meeting-words">
            <h2>{here.length > 1 ? `You, ${namesOf(room, here)} said yes.` : "You’ve both said yes."}</h2>
            <button type="button" className="primary" onClick={() => setMet(true)}>Bring our worlds together</button>
          </div>
        )}
      </div>
      {met && (
        <>
          <nav className="view-tabs" aria-label="Parts of this room">
            {tabs.map(([id, label]) => <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}>{label}</button>)}
          </nav>
          {tab === "links" && here.length > 1 && (
            <div className="with-whom" role="group" aria-label="Whose pieces to compare with yours">
              <span className="muted">You and</span>
              {here.map((id) => <button key={id} type="button" aria-pressed={partner === id} onClick={() => setChosen(id)}>{room.names[id]}</button>)}
            </div>
          )}
          {tab === "links" && <Links key={partner} room={room} me={me} partnerId={partner} mine={mine} theirs={pieces[partner]} links={links[partner]} />}
          {tab === "pieces" && <Worlds room={room} me={me} others={here} pieces={pieces} links={allLinks} sheet={sheet} canAdd={sheetOpen} onTakeBack={onTakeBack} />}
          {tab === "sheet" && (sheetOpen
            ? <SharedSheet room={room} me={me} pieces={worlds.flatMap((id) => pieces[id])} items={sheet} />
            : <div className="empty"><h2>Not open to you yet</h2><p>Everyone here can write on the Shared Sheet, so it waits until {namesOf(room, waitsFor)} {waitsFor.length > 1 ? "have" : "has"} said yes to you.</p></div>)}
        </>
      )}
    </section>
  );
}

type Sides = { room: Room; me: string; partnerId: string; mine: Piece[]; theirs: Piece[]; links: Link[] };

function Links({ room, me, partnerId, mine, theirs, links }: Sides) {
  const partner = room.names[partnerId], between: [string, string] = [me, partnerId];
  const [editing, setEditing] = useState<Pair | "new" | null>(null);
  const { working, notice, run } = useTask();
  const byId = useMemo(() => new Map([...mine, ...theirs].map((p) => [p.id, p])), [mine, theirs]);
  const whole = links.filter((l) => l.pieceIds.every((id) => byId.has(id)));
  const known = new Set(links.map((l) => l.id));
  const suggestions = suggestLinks([...mine, ...theirs]).filter((s) => !known.has(s.id)).map((s) => ({ ...s, between }));
  const agreed = whole.filter((l) => linkState(l) === "agreed"), aside = whole.filter((l) => linkState(l) === "aside");
  const waiting = whole.filter((l) => linkState(l) === "waiting");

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
      {editing && <LinkDialog roomId={room.id} me={me} partner={partner} between={between} mine={mine} theirs={theirs} start={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function LinkDialog({ roomId, me, partner, between, mine, theirs, start, onClose }: { roomId: string; me: string; partner: string; between: [string, string]; mine: Piece[]; theirs: Piece[]; start: Pair | null; onClose: () => void }) {
  const { working, notice, run } = useTask();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const ids: [string, string] = start?.pieceIds ?? [String(form.get("mine")), String(form.get("theirs"))];
    if (await run(() => saveLink(roomId, { id: linkId(...ids), between, pieceIds: ids, kind: form.get("kind") as LinkKind, note: String(form.get("note")) }, me))) onClose();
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

type WorldsProps = { room: Room; me: string; others: string[]; pieces: Lists<Piece>; links: Link[]; sheet: SheetItem[]; canAdd: boolean; onTakeBack: () => void };
function Worlds({ room, me, others, pieces, links, sheet, canAdd, onTakeBack }: WorldsProps) {
  const mine = pieces[me];
  const [editing, setEditing] = useState<Piece | null>(null);
  const [removing, setRemoving] = useState<Piece | null>(null);
  const { working, notice, run } = useTask();
  const toSheet = (p: Piece) => canAdd && (
    <button type="button" aria-label={`Add ${pieceLabel(p)} to the Shared Sheet`} disabled={working}
      onClick={() => void run(() => addToSheet(room.id, me, { pieceId: p.id, text: "", color: "#ffffff", x: 20 + Math.random() * 50, y: 20 + Math.random() * 40, width: 22, rotation: Math.round(Math.random() * 8 - 4), z: Date.now() }), "Added to the Shared Sheet.")}>Add to sheet</button>
  );
  return (
    <div className="worlds">
      <Notice notice={notice} />
      <div className="worlds-sides" data-group={others.length > 1 || undefined}>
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
        {others.map((id) => (
          <section key={id} className="their-world" aria-labelledby={`world-${id}`}>
            <h2 id={`world-${id}`}>{room.names[id]}’s</h2>
            <div className="pieces">{pieces[id].map((p) => <PieceCard key={p.id} piece={p} owner={room.names[id]}><span className="button-row">{toSheet(p)}</span></PieceCard>)}</div>
            {pieces[id].length === 0 && <p>{room.names[id]} isn’t sharing anything now.</p>}
          </section>
        ))}
      </div>
      {editing && (
        <Dialog title="What it means to you" onClose={() => setEditing(null)}>
          <form onSubmit={(e) => { e.preventDefault(); const words = String(new FormData(e.currentTarget).get("meaning")); void run(() => changeMeaning(room.id, me, editing.id, words), "Changed your words.").then((done) => done && setEditing(null)); }}>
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
          <div className="actions"><button type="button" onClick={() => setRemoving(null)}>Cancel</button><button type="button" className="danger" disabled={working} onClick={() => void run(() => unshare(room.id, me, removing.id, links, sheet), "Not shared any more.").then((done) => done && setRemoving(null))}>Stop sharing</button></div>
        </Dialog>
      )}
    </div>
  );
}
