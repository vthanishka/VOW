import type { Metadata } from "next";
import { Suspense } from "react";
import { Saved } from "@/components/collections";

export const metadata: Metadata = { title: "Saved" };

export default function Page() {
  return <Suspense fallback={<p role="status">Loading…</p>}><Saved /></Suspense>;
}
