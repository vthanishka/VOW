import type { Metadata } from "next";
import { Yearbooks } from "@/components/yearbook/yearbooks";

export const metadata: Metadata = { title: "Yearbook" };

export default function Page() {
  return (
    <>
      <h1>Yearbook</h1>
      <p className="lead">Boards hold what you imagine. This is for what really happened.</p>
      <Yearbooks />
    </>
  );
}
