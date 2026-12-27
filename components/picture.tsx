"use client";

import { useState } from "react";
import type { ImageAsset } from "@/lib/types";
import { useImageUrl } from "@/lib/uploads";

export const titleOf = (image: ImageAsset) => image.title || "Untitled image";

/** On the wall, wide photos are trimmed to taller shapes so the columns stay staggered. Opening one shows all of it. */
const TALLER = [1.2, 0.92, 1.3, 1.05, 0.8];
export function wallHeight({ id, width, height }: ImageAsset): number {
  const own = height / width;
  if (own >= 1) return Math.min(own, 1.8);
  const number = [...id].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 9973, 7);
  return Math.max(own, TALLER[number % TALLER.length]);
}

function softly(img: HTMLImageElement) {
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) img.animate([{ filter: "opacity(0)" }, { filter: "opacity(1)" }], { duration: 420, easing: "ease-out" });
}

export function Picture({ image, ratio = image.height / image.width }: { image: ImageAsset; ratio?: number }) {
  const [failed, setFailed] = useState(false);
  const url = useImageUrl(image.thumbUrl);
  const style = { aspectRatio: 1 / ratio, objectFit: "cover" as const, backgroundColor: image.color };
  if (failed || url === null) return <div className="picture-missing" style={style}>This image couldn’t load.</div>;
  return (
    <img
      src={url}
      alt={titleOf(image)}
      width={image.width}
      height={image.height}
      loading="lazy"
      style={style}
      // It fades in over its own colour, rather than popping in.
      onLoad={(e) => softly(e.currentTarget)}
      onError={() => setFailed(true)}
    />
  );
}

/** A picture that only decorates something already described in words. */
export function Cover({ image }: { image: ImageAsset }) {
  const url = useImageUrl(image.thumbUrl);
  return <img src={url ?? undefined} alt="" loading="lazy" style={{ backgroundColor: image.color }} />;
}

export function Credit({ image }: { image: ImageAsset }) {
  if (image.provider === "upload") return <span className="credit">Your photo</span>;
  if (image.provider === "room") return <span className="credit">From a room</span>;
  if (image.provider === "sample") return <span className="credit">Sample image</span>;
  if (image.provider === "starter" && !image.creator) return <span className="credit">Photo from Unsplash</span>;
  return (
    <span className="credit">
      Photo{image.creator && <> by <a href={image.creatorUrl ?? undefined} target="_blank" rel="noreferrer">{image.creator}</a></>}
      {image.provider === "unsplash" && image.sourceUrl && <> on <a href={image.sourceUrl} target="_blank" rel="noreferrer">Unsplash</a></>}
      {image.provider === "pexels" && image.sourceUrl && <> on <a href={image.sourceUrl} target="_blank" rel="noreferrer">Pexels</a></>}
    </span>
  );
}
