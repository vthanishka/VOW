import type { Metadata } from "next";
import { Suspense } from "react";
import { Collections } from "@/components/collections";

export const metadata: Metadata = { title: "Collections" };

export default function Page() {
  return <Suspense fallback={<p role="status">Loading…</p>}><Collections /></Suspense>;
}
