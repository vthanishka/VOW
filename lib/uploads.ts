"use client";

import { useEffect, useState } from "react";
import { UserError } from "./names.ts";
import { load, parse } from "./repository.ts";
import type { ImageAsset } from "./types.ts";

/**
 * Your own photos. They're too big for the storage the rest of the library
 * uses, so they live in the browser's database, and the library keeps an
 * address like "upload:abc". Nothing is sent over the internet.
 */

const PREFIX = "upload:";
const MAX_SIDE = 1800;
const DAY = 86_400_000;

type StoredFile = { blob: Blob; addedAt: number };

let opening: Promise<IDBDatabase> | null = null;
function open(): Promise<IDBDatabase> {
  opening ??= new Promise((resolve, reject) => {
    const request = indexedDB.open("vow", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("files");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  opening.catch(() => (opening = null));
  return opening;
}

async function files<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const database = await open();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction("files", mode);
    const request = action(transaction.objectStore("files"));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = transaction.onerror = () => reject(transaction.error);
  });
}

/** Shrinks a photo to a sensible size, saves it, and describes it like any other image. */
export async function saveUpload(file: File): Promise<ImageAsset> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new UserError(`“${file.name}” isn’t a picture this browser can open. Try a JPG or PNG.`);
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.86));
  const id = PREFIX + crypto.randomUUID();
  try {
    if (!blob) throw new Error("no picture data");
    await files("readwrite", (store) => store.put({ blob, addedAt: Date.now() } satisfies StoredFile, id));
  } catch {
    throw new UserError("Your browser couldn’t save this photo. Its storage may be full or turned off.");
  }
  return {
    id,
    provider: "upload",
    title: file.name.replace(/\.[^.]+$/, "").slice(0, 100),
    thumbUrl: id,
    fullUrl: id,
    sourceUrl: null,
    creator: null,
    creatorUrl: null,
    width: canvas.width,
    height: canvas.height,
    color: "#ead8c9",
  };
}

const addresses = new Map<string, Promise<string | null>>();

function addressOf(url: string): Promise<string | null> {
  let address = addresses.get(url);
  if (!address) {
    address = files<StoredFile | undefined>("readonly", (store) => store.get(url))
      .then((stored) => (stored ? URL.createObjectURL(stored.blob) : null))
      .catch(() => null);
    addresses.set(url, address);
  }
  return address;
}

/** A small copy of one of your photos, as text, for sharing in a Room. */
export async function smallCopy(url: string): Promise<string> {
  const stored = await files<StoredFile | undefined>("readonly", (store) => store.get(url)).catch(() => undefined);
  if (!stored) throw new UserError("One of your photos is missing from this browser. Take it out and try again.");
  const bitmap = await createImageBitmap(stored.blob);
  const canvas = document.createElement("canvas");
  for (let side = 1000; ; side *= 0.7) {
    const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const copy = canvas.toDataURL("image/webp", 0.78);
    if (copy.length < 280_000 || side < 200) return copy;
  }
}

/** Turns an image's saved address into one the page can show. Undefined while loading, null if missing. */
export function useImageUrl(url: string): string | null | undefined {
  const uploaded = url.startsWith(PREFIX);
  const [found, setFound] = useState<{ url: string; address: string | null }>();
  useEffect(() => {
    if (!uploaded) return;
    let current = true;
    addressOf(url).then((address) => current && setFound({ url, address }));
    return () => {
      current = false;
    };
  }, [url, uploaded]);
  if (!uploaded) return url;
  return found?.url === url ? found.address : undefined;
}

/** Deletes photos nothing has used for a day. Skipped if the library can't be read, to be safe. */
export async function removeUnusedUploads() {
  try {
    const raw = load(localStorage);
    const library = raw === null ? null : parse(raw);
    if (!library) return;
    const keys = await files("readonly", (store) => store.getAllKeys());
    for (const key of keys) {
      if (typeof key !== "string" || Object.hasOwn(library.images, key)) continue;
      const stored = await files<StoredFile | undefined>("readonly", (store) => store.get(key));
      if (stored && Date.now() - stored.addedAt > DAY) await files("readwrite", (store) => store.delete(key));
    }
  } catch {
    // Tidying up can wait until next time.
  }
}
