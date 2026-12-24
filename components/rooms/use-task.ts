"use client";

import { useCallback, useState } from "react";
import { roomMessage } from "@/lib/rooms";

/** Runs one request at a time and keeps the message to show afterwards. */
export function useTask() {
  const [working, setWorking] = useState(false);
  const [notice, setNotice] = useState({ text: "", error: false });
  const run = useCallback(async (task: () => Promise<unknown>, success = "") => {
    setWorking(true);
    let problem: unknown;
    try {
      await task();
    } catch (error) {
      problem = error ?? {};
    }
    setNotice({ text: problem ? roomMessage(problem) : success, error: Boolean(problem) });
    setWorking(false);
    return !problem;
  }, []);
  return { working, notice, run };
}
