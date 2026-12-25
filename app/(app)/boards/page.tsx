import type { Metadata } from "next";
import { Suspense } from "react";
import { Boards } from "@/components/boards";

export const metadata: Metadata = { title: "Boards" };

export default function Page() {
  return <Suspense><Boards /></Suspense>;
}
