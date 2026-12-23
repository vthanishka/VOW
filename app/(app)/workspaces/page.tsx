import type { Metadata } from "next";
import { WorkspaceManager } from "@/components/workspace-manager";

export const metadata: Metadata = { title: "Workspaces" };

export default function Page() {
  return (
    <>
      <h1>Workspaces</h1>
      <p className="lead">Separate spaces for your boards and collections. They’re saved in this browser only, not in the cloud.</p>
      <WorkspaceManager />
    </>
  );
}
