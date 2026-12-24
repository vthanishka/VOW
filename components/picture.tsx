"use client";

import { useState } from "react";
import type { ImageAsset } from "@/lib/types";
import { useImageUrl } from "@/lib/uploads";

export const titleOf = (image: ImageAsset) => image.title || "Untitled image";

export function Picture({ image }: { image: ImageAsset }) {
  const [failed, setFailed] = useState(false);
  const url = useImageUrl(image.thumbUrl);
  const style = { aspectRatio: `${image.width} / ${image.height}`, backgroundColor: image.color };
  if (failed || url === null) return <div className="picture-missing" style={style}>This image couldn’t load.</div>;
  return (
    <img
      src={url}
      alt={titleOf(image)}
      width={image.width}
      height={image.height}
      loading="lazy"
      style={style}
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
  if (image.provider === "sample") return <span className="credit">Sample image</span>;
  if (image.provider === "starter" && !image.creator) return <span className="credit">Photo from Unsplash</span>;
  return (
    <span className="credit">
      Photo{image.creator && <> by <a href={image.creatorUrl ?? undefined} target="_blank" rel="noreferrer">{image.creator}</a></>}
      {image.provider === "pexels" && image.sourceUrl && <> on <a href={image.sourceUrl} target="_blank" rel="noreferrer">Pexels</a></>}
    </span>
  );
}
