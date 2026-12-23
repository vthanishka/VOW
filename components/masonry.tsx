"use client";

import { useEffect, useRef, useState } from "react";
import { Credit, Picture } from "@/components/picture";
import type { ImageAsset } from "@/lib/types";

const COLUMN_WIDTH = 240;
/** Rough height of the buttons and credit under each picture, as a share of its width. */
const FOOTER = 0.35;

/**
 * Staggered columns. Each picture goes to the shortest column, so pictures
 * already on screen stay put when more are added.
 */
export function Masonry({ images, actions }: { images: ImageAsset[]; actions: (image: ImageAsset) => React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [columnCount, setColumnCount] = useState(4);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      setColumnCount(Math.max(2, Math.floor(entry.contentRect.width / COLUMN_WIDTH)));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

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
          {column.images.map((image) => (
            <article key={image.id} className="card">
              <Picture image={image} />
              <div className="card-actions">{actions(image)}</div>
              <Credit image={image} />
            </article>
          ))}
        </div>
      ))}
    </div>
  );
}
