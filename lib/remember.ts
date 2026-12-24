"use client";

import { useCallback, useEffect, useState } from "react";

/** A small choice that's remembered in this browser, such as grid or list. Returns the default until the page has loaded. */
export function useRemembered<T>(key: string, initial: T, valid: (value: unknown) => value is T) {
  const [value, setValue] = useState(initial);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? "null");
      if (valid(saved)) setValue(saved);
    } catch {
      // Not worth interrupting anyone over.
    }
    // The key and check never change while a component is on screen.
  }, []);
  const change = useCallback((next: T) => {
    setValue(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // It still applies until the page closes.
    }
  }, [key]);
  return [value, change] as const;
}

export const isOneOf = <T extends string>(...allowed: T[]) => (value: unknown): value is T => allowed.includes(value as T);
