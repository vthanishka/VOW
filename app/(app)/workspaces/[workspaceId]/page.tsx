import type { Metadata } from "next";
import { WorkspaceOverview } from "@/components/workspace-overview";

export const metadata: Metadata = { title: "Workspace" };

export default async function Page({ params }: { params: Promise<{ workspaceId: string }> }) {
  return <WorkspaceOverview id={(await params).workspaceId} />;
}
