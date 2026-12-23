import type { Metadata } from "next";
import { CollectionShelf } from "@/components/shelves";

export const metadata: Metadata = { title: "Collection" };

export default async function Page({ params }: { params: Promise<{ collectionId: string }> }) {
  return <CollectionShelf id={(await params).collectionId} />;
}
