import type { Metadata } from "next";
import { Suspense } from "react";
import { Rooms } from "@/components/rooms/rooms";

export const metadata: Metadata = { title: "Rooms" };

export default function Page() {
  return <Suspense><Rooms /></Suspense>;
}
