"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { confetti } from "@/components/cute";
import { localDate } from "@/lib/dates";
import type { Library } from "@/lib/types";
import { changeLibrary } from "@/lib/use-library";
import { addVows, askedAbout, keepVow, letGo, waitingFor, yearOldVow } from "@/lib/vows";

/** Takes in a vow that was typed on the home page, and brings back one from a year ago. */
export function VowNotes({ id, library }: { id: string; library: Library }) {
  const [kept, setKept] = useState("");
  const [cheered, setCheered] = useState(false);
  useEffect(() => {
    try {
      const mine = waitingFor(localStorage, id);
      if (!mine.length || changeLibrary((l) => addVows(l, mine))) return;
      letGo(localStorage, mine.map((v) => v.id));
      setKept(mine.at(-1)!.text);
    } catch {
      // It keeps waiting for next time.
    }
  }, [id]);
  const old = yearOldVow(library);
  return (
    <>
      {kept && (
        <section aria-labelledby="kept-vow">
          <h2 id="kept-vow">Your vow is safe</h2>
          <p>“{kept}” is in your <Link href="/yearbook">Yearbook</Link>. We’ll bring it back in a year.</p>
          <button type="button" onClick={() => setKept("")}>OK</button>
        </section>
      )}
      {cheered && !old && <section><p role="status">You kept your promise to yourself. That’s everything.</p><button type="button" onClick={() => setCheered(false)}>OK</button></section>}
      {old && (
        <section aria-labelledby="old-vow">
          <h2 id="old-vow">A vow from {new Date(old.createdAt).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</h2>
          <p>You wrote: “{old.text}”. Did you do it?</p>
          <div className="button-row">
            <button type="button" className="primary" onClick={() => { if (!changeLibrary((l) => keepVow(l, old.id, localDate()))) { setCheered(true); confetti(); } }}>I did it</button>
            <button type="button" onClick={() => void changeLibrary((l) => askedAbout(l, old.id))}>Still on my way</button>
          </div>
        </section>
      )}
    </>
  );
}
