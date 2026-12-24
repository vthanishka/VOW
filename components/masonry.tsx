"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Credit, Picture, titleOf } from "@/components/picture";
import type { ImageAsset } from "@/lib/types";

const COLUMN_WIDTH = 270;
/** Rough height of the credit under each picture, as a share of its width. */
const FOOTER = 0.2;

function useColumnCount() {
  const ref = useRef<HTMLDivElement>(null);
  const [count, setCount] = useState(4);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      setCount(Math.max(2, Math.min(5, Math.floor(entry.contentRect.width / COLUMN_WIDTH))));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, count] as const;
}

/**
 * Staggered columns. Each picture goes to the shortest column, so pictures
 * already on screen stay put when more are added.
 */
export function Masonry({ images, actions, onOpen }: {
  images: ImageAsset[];
  actions: (image: ImageAsset) => ReactNode;
  onOpen: (image: ImageAsset) => void;
}) {
  const [ref, columnCount] = useColumnCount();
  const columns = Array.from({ length: columnCount }, () => ({ height: 0, images: [] as ImageAsset[] }));
  for (const image of images) {
    const shortest = columns.reduce((a, b) => (b.height < a.height ? b : a));
    shortest.images.push(image);
    shortest.height += image.height / image.width + FOOTER;
  }

  return (
    <div ref={ref} className="masonry">
      {columns.map((column, i) => (
        <div key={i}>
          {column.images.map((image) => <ImageCard key={image.id} image={image} actions={actions(image)} onOpen={() => onOpen(image)} />)}
        </div>
      ))}
    </div>
  );
}

export function ImageCard({ image, actions, onOpen }: { image: ImageAsset; actions: ReactNode; onOpen: () => void }) {
  return (
    <article className="card">
      <div className="card-photo">
        <button type="button" className="open-photo" aria-label={`See ${titleOf(image)}`} onClick={onOpen}><Picture image={image} /></button>
        <div className="photo-actions">{actions}</div>
      </div>
      <Credit image={image} />
    </article>
  );
}

const HEIGHTS = [130, 92, 150, 110, 75, 140, 100, 125, 84, 135, 118, 96];

/** Grey shapes in the same layout, so the page doesn't jump when pictures arrive. */
export function MasonrySkeleton() {
  const [ref, columnCount] = useColumnCount();
  return (
    <div ref={ref} className="masonry skeleton" aria-hidden>
      {Array.from({ length: columnCount }, (_, i) => (
        <div key={i}>{[0, 1, 2].map((n) => <span key={n} style={{ aspectRatio: `100 / ${HEIGHTS[(i * 5 + n) % HEIGHTS.length]}` }} />)}</div>
      ))}
    </div>
  );
}
