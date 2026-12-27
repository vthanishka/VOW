"use client";

import { useEffect, useState } from "react";

const TRIED = "vow:refreshed-at";
/** A page left open while VOW was updated asks for files that are gone. Loading it again gets the new ones. */
const OUTDATED = /ChunkLoadError|Loading (CSS )?chunk|dynamically imported module|Importing a module script failed|module factory is not available/i;

export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  const [refreshing, setRefreshing] = useState(false);
  useEffect(() => {
    if (!OUTDATED.test(`${error.name} ${error.message}`)) return;
    try {
      // Once a minute at most, so a file that's truly missing can't send anyone round in circles.
      if (Date.now() - Number(sessionStorage.getItem(TRIED) ?? 0) < 60_000) return;
      sessionStorage.setItem(TRIED, String(Date.now()));
    } catch {
      return;
    }
    setRefreshing(true);
    location.reload();
  }, [error]);
  if (refreshing) return <main role="status"><p>Getting the newest VOW…</p></main>;
  return (
    <main role="alert">
      <h1>Something went wrong</h1>
      <p>This page hit a problem. Trying again may fix it.</p>
      <button type="button" className="primary" onClick={() => (OUTDATED.test(`${error.name} ${error.message}`) ? location.reload() : reset())}>Try again</button>
    </main>
  );
}
