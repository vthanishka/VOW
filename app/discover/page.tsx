import type { Metadata } from "next";
import { PlannedPage } from "@/components/planned-page";

export const metadata: Metadata = { title: "Discover" };

export default function Page() {
  return <PlannedPage title="Discover" phase={2} purpose="Search and browse images for inspiration." />;
}
