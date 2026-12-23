import type { Metadata } from "next";
import { Rooms } from "@/components/rooms/rooms";

export const metadata: Metadata = { title: "Rooms" };

export default function Page() {
  return (
    <>
      <h1>Rooms</h1>
      <p className="lead">A place to talk and make boards with the people you’d share them with.</p>
      <Rooms />
    </>
  );
}
