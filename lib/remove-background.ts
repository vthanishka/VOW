"use client";

import type { CutOutReply, CutOutRequest } from "./cutout.worker.ts";
import { UserError } from "./names.ts";
import { MASK_SIDE } from "./subject.ts";
import type { ImageAsset } from "./types.ts";
import { addressOf, saveUpload } from "./uploads.ts";

const MAX_SIDE = 1800;
const PROBLEMS = {
  subject: "Couldn’t tell what to keep in this photo. It works best with one clear person or thing.",
  network: "The cut-out tool couldn’t be downloaded. Check your connection and try again.",
  unknown: "This browser couldn’t cut out that photo. Try a smaller one, or another browser.",
};

let worker: Worker | null = null;
let busy: Promise<unknown> = Promise.resolve();

function ask(request: CutOutRequest, onProgress: (words: string) => void): Promise<Uint8ClampedArray> {
  return new Promise((resolve, reject) => {
    worker ??= new Worker(new URL("./cutout.worker.ts", import.meta.url), { type: "module" });
    const asked = worker;
    const fail = (problem: keyof typeof PROBLEMS) => reject(new UserError(PROBLEMS[problem]));
    asked.onmessage = ({ data }: MessageEvent<CutOutReply>) => {
      if (data.type === "loading") onProgress(`Getting the cut-out tool, first time only… ${Math.round(data.share * 100)}%`);
      else if (data.type === "looking") onProgress("Cutting it out… this can take a few seconds.");
      else if (data.type === "done") resolve(new Uint8ClampedArray(data.pixels));
      else fail(data.problem);
    };
    asked.onerror = () => {
      asked.terminate();
      worker = null;
      fail("unknown");
    };
    asked.postMessage(request, [request.small, request.full]);
  });
}

function drawn(source: CanvasImageSource, width: number, height: number): ImageData {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  context.imageSmoothingQuality = "high";
  context.drawImage(source, 0, 0, width, height);
  return context.getImageData(0, 0, width, height);
}

/** Takes the background off a picture and gives back its pixels, the same size as before. One at a time. */
export function removeBackground(source: CanvasImageSource, width: number, height: number, onProgress: (words: string) => void): Promise<ImageData> {
  const next = busy.then(async () => {
    onProgress("Getting ready…");
    let small: ImageData, full: ImageData;
    try {
      full = drawn(source, width, height);
      small = drawn(source, MASK_SIDE, MASK_SIDE);
    } catch {
      throw new UserError("That photo couldn’t be read. Download it, then upload it here and try again.");
    }
    const pixels = await ask({ small: small.data.buffer as ArrayBuffer, full: full.data.buffer as ArrayBuffer, width, height }, onProgress);
    return new ImageData(pixels as Uint8ClampedArray<ArrayBuffer>, width, height);
  });
  busy = next.catch(() => {});
  return next;
}

function loadPicture(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new UserError("That photo couldn’t be loaded. Check your connection and try again."));
    image.src = url;
  });
}

/** See-through where the background was. Its colour says so, and it can't have been cut out before. */
export const isCutOut = (image: ImageAsset) => image.color === "transparent";

/** A new picture without its background, saved with your own photos. */
export async function cutOutImage(image: ImageAsset, onProgress: (words: string) => void): Promise<ImageAsset> {
  const url = image.fullUrl.startsWith("upload:") ? await addressOf(image.fullUrl) : image.fullUrl;
  if (!url) throw new UserError("That photo is missing from this browser, so it can’t be cut out.");
  const picture = await loadPicture(url), { naturalWidth, naturalHeight } = picture;
  const scale = Math.min(1, MAX_SIDE / Math.max(naturalWidth, naturalHeight));
  const pixels = await removeBackground(picture, Math.max(1, Math.round(naturalWidth * scale)), Math.max(1, Math.round(naturalHeight * scale)), onProgress);
  const canvas = document.createElement("canvas");
  canvas.width = pixels.width;
  canvas.height = pixels.height;
  canvas.getContext("2d")!.putImageData(pixels, 0, 0);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new UserError(PROBLEMS.unknown);
  const saved = await saveUpload(new File([blob], `${image.title || "Photo"} cut out.png`, { type: "image/png" }));
  return { ...saved, title: image.title ? `${image.title}, cut out`.slice(0, 100) : "Cut-out", color: "transparent" };
}
