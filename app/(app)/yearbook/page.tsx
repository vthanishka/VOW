import type { Metadata } from "next";
import { PlannedPage } from "@/components/planned-page";

export const metadata: Metadata = { title: "Yearbook" };

export default function Page() {
  return <PlannedPage title="Yearbook" phase={8} purpose="Record the moments and memories of your year." />;
}
