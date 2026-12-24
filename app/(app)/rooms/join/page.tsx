import type { Metadata } from "next";
import { Suspense } from "react";
import { JoinRoom } from "@/components/rooms/join";

export const metadata: Metadata = { title: "Join a room" };

export default function Page() {
  return <Suspense><JoinRoom /></Suspense>;
}
