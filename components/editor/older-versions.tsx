"use client";

import { useEffect, useState } from "react";
import { Dialog } from "@/components/dialog";
import type { Editor } from "@/components/editor/use-board";
import { LazyPreview } from "@/components/lazy-preview";
import { count } from "@/lib/names";
import type { Board } from "@/lib/types";
import { keepVersion, versionBoard, versionsOf, versionTime, type Version } from "@/lib/versions";

/** How the board looked before, and going back to it. The way it looks now is always kept first. */
export function OlderVersions({ board, editor, onBack, onClose }: { board: Board; editor: Editor; onBack: (time: string) => void; onClose: () => void }) {
  const [list, setList] = useState<Version[] | null>(null);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const { elements, background, images } = editor;
  useEffect(() => {
    const now = JSON.stringify([elements, background]);
    versionsOf(board.id).then((found) => setList(found.filter((v) => JSON.stringify([v.elements, v.background]) !== now)),
      () => { setList([]); setProblem("Older versions couldn’t be opened. This browser may be blocking storage, or it’s full."); });
    // Looked up once, as the board can't change while this is open.
  }, []);

  async function goBack(version: Version) {
    setBusy(true);
    setProblem("");
    try {
      await keepVersion(board.id, { elements, background }, null, images);
    } catch {
      setBusy(false);
      return setProblem("This browser couldn’t keep a copy of how your board looks now, so nothing was changed. Its storage may be full.");
    }
    version.images.forEach(editor.addImage);
    editor.edit(() => ({ elements: version.elements, background: version.background }));
    onBack(versionTime(version.at));
    onClose();
  }

  return (
    <Dialog title="Older versions" onClose={onClose}>
      <p className="muted">VOW keeps one every few minutes while you’re working, in this browser only. Going back never loses how your board looks now.</p>
      {problem && <p role="alert" className="error">{problem}</p>}
      {!list && <p role="status">Looking…</p>}
      {list?.length === 0 && !problem && <p className="no-versions">Nothing here yet. Keep creating, and come back when you change your mind.</p>}
      {!!list?.length && (
        <ul className="versions">
          {list.map((v) => (
            <li key={v.at}>
              <span className="version-look"><LazyPreview board={versionBoard(board, v)} images={{ ...images, ...Object.fromEntries(v.images.map((i) => [i.id, i])) }} /></span>
              <strong>{versionTime(v.at)}</strong>
              <span className="muted">{count(v.elements.length, "item")}</span>
              <button type="button" disabled={busy} aria-label={`Go back to this one, ${versionTime(v.at)}`} onClick={() => void goBack(v)}>Go back to this one</button>
            </li>
          ))}
        </ul>
      )}
      <div className="actions"><button type="button" onClick={onClose}>Close</button></div>
    </Dialog>
  );
}
