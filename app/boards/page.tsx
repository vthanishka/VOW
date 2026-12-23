import type { Metadata } from "next";
import { PlannedPage } from "@/components/planned-page";

export const metadata: Metadata = { title: "Boards" };

export default function Page() {
  return <PlannedPage title="Boards" phase={4} purpose="Your vision boards. Each board belongs to one workspace." />;
}
