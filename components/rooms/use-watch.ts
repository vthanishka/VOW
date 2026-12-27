"use client";

import { useEffect, useState } from "react";

const AGAIN = 15_000, MOST_TRIES = 4;

/** Keeps listening to one of a room's extras. The database gives up for good after any refusal, so this asks again a few times. */
export function useWatch(start: (onError: () => void) => () => void) {
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const stop = start(() => { if (tries < MOST_TRIES) timer = setTimeout(() => setTries(tries + 1), AGAIN); });
    return () => { clearTimeout(timer); stop(); };
  }, [start, tries]);
}
