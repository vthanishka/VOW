import type { Metadata } from "next";
import { PlannedPage } from "@/components/planned-page";

export const metadata: Metadata = { title: "VOW Rooms" };

export default function Page() {
  return <PlannedPage title="VOW Rooms" phase={7} purpose="Invite friends and choose which parts of your boards to reveal to each other." />;
}
