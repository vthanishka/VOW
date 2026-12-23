/** Shapes of the data Visync works with. Add a type when its feature is built. */

export type Workspace = {
  id: string;
  name: string;
  /** ISO date strings, so they can be saved as plain text. */
  createdAt: string;
  updatedAt: string;
};

export type WorkspaceState = {
  workspaces: Workspace[];
  activeId: string;
};
