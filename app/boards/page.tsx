import type { Metadata } from "next";
import { Boards } from "@/components/boards";

export const metadata: Metadata = { title: "Boards" };

export default function Page() {
  return (
    <>
      <h1>Boards</h1>
      <p className="lead">Your vision boards. These belong to the workspace you’re in.</p>
      <Boards />
    </>
  );
}
