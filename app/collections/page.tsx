import type { Metadata } from "next";
import { PlannedPage } from "@/components/planned-page";

export const metadata: Metadata = { title: "Collections" };

export default function Page() {
  return <PlannedPage title="Collections" phase={3} purpose="Named groups of images. Each collection belongs to one workspace." />;
}
