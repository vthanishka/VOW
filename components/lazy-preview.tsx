"use client";

import { useEffect, useRef, useState } from "react";
import { BoardPreview } from "@/components/board-preview";
import type { Board, Library } from "@/lib/types";

/** A board's picture that waits until it's nearly in view, so a long row of them doesn't fetch every photo at once. */
export function LazyPreview({ board, images }: { board: Board; images: Library["images"] }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (near) return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), { rootMargin: "240px" });
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, [near]);
  return (
    <span ref={ref} className="lazy-preview" style={{ aspectRatio: `${board.width} / ${board.height}` }}>
      {near ? <BoardPreview board={board} images={images} /> : <i style={{ background: board.background.color }} />}
    </span>
  );
}
