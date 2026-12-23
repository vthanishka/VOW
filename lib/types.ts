/** Shapes of the data Visync works with. Dates are ISO strings so they can be saved as text. */

export type Workspace = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
};

/** A picture from an image source. Everything else refers to it by id. */
export type ImageAsset = {
  /** Source name plus the source's own id, such as "pexels:123". */
  id: string;
  provider: string;
  title: string;
  thumbUrl: string;
  fullUrl: string;
  sourceUrl: string | null;
  creator: string | null;
  creatorUrl: string | null;
  width: number;
  height: number;
  /** Shown while the picture loads. */
  color: string;
};

export type ImageEntry = { imageId: string; addedAt: string };

export type CollectionGroup = { id: string; workspaceId: string; name: string };

export type Collection = {
  id: string;
  workspaceId: string;
  groupId: string | null;
  name: string;
  createdAt: string;
  updatedAt: string;
  /** In display order. */
  imageIds: string[];
};

/** Positions and sizes are in board units, so they don't depend on the screen. */
export type BoardElement = {
  id: string;
  type: "image";
  imageId: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
};

export type Board = {
  id: string;
  workspaceId: string;
  name: string;
  width: number;
  height: number;
  createdAt: string;
  updatedAt: string;
  /** Back to front. */
  elements: BoardElement[];
};

/** Everything Visync saves. Saved and Basket are shared by all workspaces. */
export type Library = {
  workspaces: Workspace[];
  activeId: string;
  images: Record<string, ImageAsset>;
  saved: ImageEntry[];
  basket: ImageEntry[];
  groups: CollectionGroup[];
  collections: Collection[];
  boards: Board[];
};
