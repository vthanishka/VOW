"use client";

import { useState, type FormEvent } from "react";
import { Heart, X } from "lucide-react";
import { confetti, littleHearts } from "@/components/cute";
import { localDate } from "@/lib/dates";
import type { Library } from "@/lib/types";
import { changeLibrary } from "@/lib/use-library";
import { deleteVow, keepVow, LONGEST, makeVow } from "@/lib/vows";

const SHOWN = 6;

/** The vows someone made, as little notes above their Yearbooks. */
export function Vows({ library, say }: { library: Library; say: (text: React.ReactNode) => void }) {
  const [problem, setProblem] = useState("");
  const [all, setAll] = useState(false);
  const vows = library.vows ?? [];
  const change = (work: (l: Library) => Library) => { const p = changeLibrary(work); setProblem(p ?? ""); return !p; };

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget, button = form.querySelector("button")!;
    if (!change((l) => makeVow(l, String(new FormData(form).get("vow") ?? "")))) return;
    form.reset();
    littleHearts(button);
  }
  return (
    <section className="vows" aria-labelledby="vows">
      <h2 id="vows">Your vows</h2>
      <form onSubmit={add}>
        <input name="vow" aria-label="A new vow" placeholder="this year, I will…" maxLength={LONGEST} autoComplete="off" />
        <button type="submit">Keep it</button>
      </form>
      {problem && <p role="alert" className="error">{problem}</p>}
      {vows.length > 0 && (
        <ul>
          {vows.slice(0, all ? undefined : SHOWN).map((v) => (
            <li key={v.id} data-kept={v.kept ? "" : undefined}>
              <p>{v.text}</p>
              <span className="muted">{new Date(v.createdAt).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</span>
              <button type="button" aria-pressed={Boolean(v.kept)} aria-label={`I kept this vow: ${v.text}`} onClick={(e) => {
                const box = e.currentTarget.getBoundingClientRect();
                if (change((l) => keepVow(l, v.id, v.kept ? undefined : localDate())) && !v.kept) confetti(box.x + box.width / 2, box.y, 50);
              }}><Heart size={14} aria-hidden fill={v.kept ? "currentColor" : "none"} /> {v.kept ? "I did it" : "Did it?"}</button>
              <button type="button" className="vow-away" aria-label={`Delete this vow: ${v.text}`} onClick={() => change((l) => deleteVow(l, v.id)) && say(<>Deleted that vow. <button type="button" onClick={() => { if (change((l) => ({ ...l, vows: [v, ...(l.vows ?? []).filter((o) => o.id !== v.id)].sort((a, b) => b.createdAt.localeCompare(a.createdAt)) }))) say("Put it back."); }}>Undo</button></>)}><X size={14} aria-hidden /></button>
            </li>
          ))}
        </ul>
      )}
      {vows.length > SHOWN && <button type="button" className="link-button" onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${vows.length}`}</button>}
    </section>
  );
}
