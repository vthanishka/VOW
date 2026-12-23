import type { Metadata } from "next";
import { BoardPage } from "@/components/editor/board-page";

export const metadata: Metadata = { title: "Board" };

export default async function Page({ params }: { params: Promise<{ boardId: string }> }) {
  return <BoardPage id={(await params).boardId} />;
}
