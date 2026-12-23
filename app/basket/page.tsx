import type { Metadata } from "next";
import { PlannedPage } from "@/components/planned-page";

export const metadata: Metadata = { title: "Basket" };

export default function Page() {
  return <PlannedPage title="Basket" phase={3} purpose="A temporary pile of images to sort later. It is shared across all your workspaces." />;
}
