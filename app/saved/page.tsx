import type { Metadata } from "next";
import { PlannedPage } from "@/components/planned-page";

export const metadata: Metadata = { title: "Saved" };

export default function Page() {
  return <PlannedPage title="Saved" phase={3} purpose="Your permanent library of saved images. It is shared across all your workspaces." />;
}
