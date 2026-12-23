import type { Metadata } from "next";
import { BasketShelf } from "@/components/shelves";

export const metadata: Metadata = { title: "Basket" };

export default function Page() {
  return (
    <>
      <h1>Basket</h1>
      <p className="lead">A temporary pile to sort into collections and boards. Shared across all your workspaces.</p>
      <BasketShelf />
    </>
  );
}
