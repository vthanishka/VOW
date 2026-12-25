import type { Metadata } from "next";
import { Boards } from "@/components/boards";

export const metadata: Metadata = { title: "Boards" };

export default function Page() {
  return <Boards />;
}
