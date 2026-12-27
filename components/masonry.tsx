"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Credit, Picture, titleOf, wallHeight } from "@/components/picture";
import type { ImageAsset } from "@/lib/types";

const COLUMN_WIDTH = 232;
/** Rough space between pictures, as a share of a column's width. */
const GAP = 0.06;

export function useColumnCount(width = COLUMN_WIDTH) {
  const ref = useRef<HTMLDivElement>(null);
  const [count, setCount] = useState(5);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      setCount(Math.max(2, Math.min(8, Math.floor(entry.contentRect.width / width))));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [width]);
  return [ref, count] as const;
}

/** Shares things out so that each goes to the shortest column. */
export function inColumns(images: ImageAsset[], count: number): ImageAsset[][] {
  const columns = Array.from({ length: count }, () => ({ height: 0, images: [] as ImageAsset[] }));
  for (const image of images) {
    const shortest = columns.reduce((a, b) => (b.height < a.height ? b : a));
    shortest.images.push(image);
    shortest.height += wallHeight(image) + GAP;
  }
  return columns.map((c) => c.images);
}

/** Something that isn't a photo, put among them. `height` is a share of its width. */
export type Between = { key: string; after: number; height: number; content: ReactNode };

/**
 * Staggered columns. Each picture goes to the shortest column, so pictures
 * already on screen stay put when more are added.
 */
export function Masonry({ images, actions, onOpen, between = [] }: {
  images: ImageAsset[];
  actions: (image: ImageAsset) => ReactNode;
  onOpen: (image: ImageAsset) => void;
  between?: Between[];
}) {
  const [ref, columnCount] = useColumnCount();
  const columns = Array.from({ length: columnCount }, () => ({ height: 0, items: [] as ReactNode[] }));
  const put = (height: number, item: ReactNode) => {
    const shortest = columns.reduce((a, b) => (b.height < a.height ? b : a));
    shortest.items.push(item);
    shortest.height += height + GAP;
  };
  images.forEach((image, i) => {
    for (const b of between) if (b.after === i) put(b.height, <div key={b.key}>{b.content}</div>);
    put(wallHeight(image), <ImageCard key={image.id} image={image} actions={actions(image)} onOpen={() => onOpen(image)} />);
  });

  return (
    <div ref={ref} className="masonry">
      {columns.map((column, i) => <div key={i}>{column.items}</div>)}
    </div>
  );
}

export function ImageCard({ image, actions, onOpen }: { image: ImageAsset; actions: ReactNode; onOpen: () => void }) {
  return (
    <article className="card">
      <div className="card-photo">
        <button type="button" className="open-photo" aria-label={`See ${titleOf(image)}`} onClick={onOpen}><Picture image={image} ratio={wallHeight(image)} /></button>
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
