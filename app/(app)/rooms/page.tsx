import type { Metadata } from "next";
import { Suspense } from "react";
import { Rooms } from "@/components/rooms/rooms";

export const metadata: Metadata = { title: "Rooms" };

export default function Page() {
  return (
    <>
      <h1>Rooms</h1>
      <p className="lead">You and one other person each choose a few things to share. Nothing is revealed until you’ve both said yes.</p>
      <Suspense><Rooms /></Suspense>
    </>
  );
}
