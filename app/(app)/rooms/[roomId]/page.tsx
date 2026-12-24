import type { Metadata } from "next";
import { Suspense } from "react";
import { RoomPage } from "@/components/rooms/room";

export const metadata: Metadata = { title: "Room" };

export default async function Page({ params }: { params: Promise<{ roomId: string }> }) {
  const { roomId } = await params;
  return <Suspense><RoomPage id={roomId} /></Suspense>;
}
