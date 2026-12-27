"use client";

import { useEffect, useState } from "react";
import { UserError } from "./names.ts";
import { OLD_STORAGE_KEY, STORAGE_KEY } from "./repository.ts";
import type { ImageAsset } from "./types.ts";
import { tidyVersions } from "./versions.ts";

/**
 * Your own photos. They're too big for the storage the rest of the library
 * uses, so they live in the browser's database, and the library keeps an
 * address like "upload:abc". lib/cloud.ts sends a copy to your account, and
 * brings back any that this browser doesn't have.
 */

export const PREFIX = "upload:";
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

/** Set while someone is logged in: brings a photo from their account when this browser doesn't have it. */
let fetchMissing: ((id: string) => Promise<Blob | null>) | null = null;
export function setPhotoSource(source: typeof fetchMissing) {
  fetchMissing = source;
}
export const storedPhoto = (id: string) => files<StoredFile | undefined>("readonly", (store) => store.get(id)).then((stored) => stored?.blob ?? null);
export const forgetPhoto = (id: string) => files("readwrite", (store) => store.delete(id));

/** One of your photos, from this browser or from your account. */
async function photo(id: string): Promise<Blob | null> {
  const here = await storedPhoto(id).catch(() => null);
  if (here || !fetchMissing) return here;
  const found = await fetchMissing(id).catch(() => null);
  if (found) await files("readwrite", (store) => store.put({ blob: found, addedAt: Date.now() } satisfies StoredFile, id)).catch(() => {});
  return found;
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
    color: "#d3e2fc",
  };
}

const addresses = new Map<string, Promise<string | null>>();

/** Where the page can show one of your photos from. Null if it's missing. */
export function addressOf(url: string): Promise<string | null> {
  let address = addresses.get(url);
  if (!address) {
    address = photo(url).then((blob) => {
      if (blob) return URL.createObjectURL(blob);
      // It may still be on its way from another device, so the next one to ask looks again.
      addresses.delete(url);
      return null;
    });
    addresses.set(url, address);
  }
  return address;
}

/** A small copy of one of your photos, as text, for sharing in a Room. */
export async function smallCopy(url: string): Promise<string> {
  const stored = await photo(url);
  if (!stored) throw new UserError("One of your photos is missing from this browser. Take it out and try again.");
  const bitmap = await createImageBitmap(stored);
  const canvas = document.createElement("canvas");
  for (let side = 1000; ; side *= 0.7) {
    const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const copy = canvas.toDataURL("image/webp", 0.78);
    // Some browsers can't write WebP and answer with a PNG. A PNG keeps see-through parts but is bigger, so it may take more room.
    if (copy.length < (copy.startsWith("data:image/png") ? 640_000 : 280_000) || side < 200) return copy;
  }
}

/** Turns an image's saved address into one the page can show. Undefined while loading, null if missing. */
export function useImageUrl(url: string): string | null | undefined {
  const uploaded = url.startsWith(PREFIX);
  const [found, setFound] = useState<{ url: string; address: string | null }>();
  useEffect(() => {
    if (!uploaded) return;
    let current = true, tries = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const look = () => void addressOf(url).then((address) => {
      if (!current) return;
      setFound({ url, address });
      if (!address && fetchMissing && ++tries < 5) timer = setTimeout(look, tries * 8000);
    });
    look();
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [url, uploaded]);
  if (!uploaded) return url;
  return found?.url === url ? found.address : undefined;
}

/** Every library kept in this browser, backups included, whoever it belongs to. */
const everyLibrary = () => Object.keys(localStorage).filter((key) => key.startsWith(STORAGE_KEY) || key === OLD_STORAGE_KEY).map((key) => localStorage.getItem(key) ?? "");

/** Deletes photos that no library, and no older version of a board, in this browser has used for a day. */
export async function removeUnusedUploads() {
  try {
    const keys = await files("readonly", (store) => store.getAllKeys());
    const libraries = everyLibrary(), older = await tidyVersions((boardId) => libraries.some((text) => text.includes(boardId)), PREFIX);
    for (const key of keys) {
      if (typeof key !== "string" || older.has(key) || everyLibrary().some((text) => text.includes(key))) continue;
      const stored = await files<StoredFile | undefined>("readonly", (store) => store.get(key));
      if (stored && Date.now() - stored.addedAt > DAY) await forgetPhoto(key);
    }
  } catch {
    // Tidying up can wait until next time.
  }
}
