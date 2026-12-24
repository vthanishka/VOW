import type { Metadata } from "next";
import { SavedShelf } from "@/components/shelves";

export const metadata: Metadata = { title: "Saved" };

export default function Page() {
  return (
    <>
      <h1>Saved</h1>
      <SavedShelf />
    </>
  );
}
