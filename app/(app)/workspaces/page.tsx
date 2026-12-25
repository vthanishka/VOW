import type { Metadata } from "next";
import { WorkspaceManager } from "@/components/workspace-manager";

export const metadata: Metadata = { title: "Workspaces" };

export default function Page() {
  return <WorkspaceManager />;
}
