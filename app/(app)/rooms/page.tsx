import type { Metadata } from "next";
import { Empty } from "@/components/library-gate";

export const metadata: Metadata = { title: "Rooms" };

export default function Page() {
  return (
    <>
      <h1>Rooms</h1>
      <p className="lead">A place to talk and make boards with the people you’d share them with.</p>
      <Empty title="Not built yet">Rooms need accounts and an online database, so people on different computers can meet. Everything else in VOW works without them.</Empty>
    </>
  );
}
