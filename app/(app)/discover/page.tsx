import type { Metadata } from "next";
import { Suspense } from "react";
import { Discover } from "@/components/discover";

export const metadata: Metadata = { title: "Discover" };

export default function Page() {
  return (
    <>
      <h1>Discover</h1>
      <p className="lead">What are you dreaming of?</p>
      <Suspense fallback={<p role="status">Loading…</p>}>
        <Discover />
      </Suspense>
    </>
  );
}
