"use client";

import { useEffect, useState } from "react";
import type { Link } from "@/lib/share-store";
import "./share.css";

const store = () => import("@/lib/share-store");

/** Every board of yours that has a link, so none is ever forgotten. Shows nothing when there are none. */
export function SharedLinks({ id }: { id: string }) {
  const [links, setLinks] = useState<Link[]>([]);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState("");
  useEffect(() => {
    let here = true;
    store().then((s) => s.myLinks(id)).then((all) => here && setLinks(all), () => {});
    return () => { here = false; };
  }, [id]);
  if (!links.length) return null;
  async function stop(link: Link) {
    setBusy(link.token);
    setProblem("");
    try {
      await (await store()).stopSharing(link.token);
      setLinks((all) => all.filter((l) => l !== link));
    } catch {
      setProblem("That didn’t work. Check your connection and try again.");
    }
    setBusy("");
  }
  return (
    <section className="shared-links" aria-labelledby="shared-links">
      <h2 id="shared-links">Boards shared by link</h2>
      <ul>
        {links.map((l) => (
          <li key={l.token}>
            <a href={`/s/${l.token}`} target="_blank" rel="noreferrer">{l.title}</a>
            <button type="button" disabled={busy === l.token} aria-label={`Stop sharing ${l.title}`} onClick={() => void stop(l)}>{busy === l.token ? "Switching off…" : "Stop sharing"}</button>
          </li>
        ))}
      </ul>
      {problem && <p role="alert" className="error">{problem}</p>}
    </section>
  );
}
