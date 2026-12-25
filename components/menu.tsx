"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** A button that opens a short list of actions. Closes on Escape, outside clicks, or after a choice. */
export function Menu({ label, button, className = "", children }: { label: string; button: ReactNode; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const close = (event: Event) => {
      const menu = ref.current;
      if (!menu?.open) return;
      if (event instanceof KeyboardEvent) {
        if (event.key !== "Escape") return;
        menu.querySelector("summary")?.focus();
      } else if (menu.contains(event.target as Node)) return;
      menu.open = false;
    };
    addEventListener("pointerdown", close);
    addEventListener("keydown", close);
    return () => {
      removeEventListener("pointerdown", close);
      removeEventListener("keydown", close);
    };
  }, []);

  return (
    <details ref={ref} className={`menu ${className}`} onToggle={({ currentTarget: menu }) => {
      if (!menu.open) return menu.removeAttribute("data-up");
      const list = menu.lastElementChild!.getBoundingClientRect();
      const floor = menu.closest(".pane")?.getBoundingClientRect().bottom ?? innerHeight;
      if (list.bottom > Math.min(innerHeight, floor)) menu.setAttribute("data-up", "");
    }}>
      <summary aria-label={label} title={label}>{button}</summary>
      <div className="menu-items" onClick={(event) => {
        if ((event.target as HTMLElement).closest("button, a")) ref.current!.open = false;
      }}>{children}</div>
    </details>
  );
}
