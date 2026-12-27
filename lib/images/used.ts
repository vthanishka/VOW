import type { ImageAsset } from "../types.ts";

const told = new Set<string>();

/** Call this when someone keeps photos. Each is counted once a visit, and only sources that ask for it are told. */
export function countKept(images: ImageAsset[]) {
  for (const { id, downloadUrl } of images) {
    if (!downloadUrl || told.has(id)) continue;
    told.add(id);
    void fetch("/api/images/used", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ address: downloadUrl }), keepalive: true }).catch(() => {});
  }
}

const SMALL = new Set("a an and the of in on at for with to from by near next its it is are his her their while under over into some several white black brown gray grey red green photo photography image picture closeup close view top person man woman people wearing holding standing sitting".split(" "));
/** The few words that say what a photo shows, for finding more like it. */
export function mainWords(title: string): string {
  return [...new Set(title.toLowerCase().match(/\p{L}{3,}/gu) ?? [])].filter((word) => !SMALL.has(word)).slice(0, 3).join(" ");
}
