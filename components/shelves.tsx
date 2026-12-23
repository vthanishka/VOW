"use client";

import Link from "next/link";
import { ImageShelf } from "@/components/image-shelf";
import { Empty, LibraryGate } from "@/components/library-gate";
import { addToBasket, removeFromBasket, removeFromCollection, reorderCollection, saveImages, unsaveImages } from "@/lib/collecting";
import { count } from "@/lib/names";

const toSaved = { label: "Save", to: "Saved", change: saveImages };
const toBasket = { label: "Add to Basket", to: "Basket", change: addToBasket };
const goDiscover = <>Find images on <Link href="/discover">Discover</Link>.</>;

export function SavedShelf() {
  return (
    <LibraryGate>
      {(library) => (
        <ImageShelf library={library} place="Saved" images={library.saved.map((e) => library.images[e.imageId])}
          remove={unsaveImages} removeWhenAdding={false} copy={[toBasket]} empty={goDiscover} />
      )}
    </LibraryGate>
  );
}

export function BasketShelf() {
  return (
    <LibraryGate>
      {(library) => (
        <ImageShelf library={library} place="Basket" images={library.basket.map((e) => library.images[e.imageId])}
          remove={removeFromBasket} removeWhenAdding copy={[toSaved]} empty={goDiscover} />
      )}
    </LibraryGate>
  );
}

export function CollectionShelf({ id }: { id: string }) {
  return (
    <LibraryGate>
      {(library) => {
        const collection = library.collections.find((c) => c.id === id);
        if (!collection) {
          return <><h1>Collection</h1><Empty title="Collection not found">It may have been deleted, or it’s in a different browser. <Link href="/collections">See all collections</Link></Empty></>;
        }
        const workspace = library.workspaces.find((w) => w.id === collection.workspaceId)?.name;
        return (
          <>
            <p><Link href="/collections">← Collections</Link></p>
            <h1>{collection.name}</h1>
            <p className="lead">{count(collection.imageIds.length, "image")} in workspace “{workspace}”</p>
            <ImageShelf library={library} place={collection.name} images={collection.imageIds.map((i) => library.images[i])}
              remove={(l, ids) => removeFromCollection(l, id, ids)} removeWhenAdding={false} copy={[toSaved, toBasket]}
              reorder={(l, imageId, by) => reorderCollection(l, id, imageId, by)} empty={goDiscover} />
          </>
        );
      }}
    </LibraryGate>
  );
}
