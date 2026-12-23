/** Shapes of the data VOW works with. Dates are ISO strings so they can be saved as text. */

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
type Placed = {
  id: string;
  /** Top left corner before turning. Items turn around their centre. */
  x: number;
  y: number;
  width: number;
  height: number;
  /** Degrees. */
  rotation: number;
  /** 0 to 1. */
  opacity: number;
  locked: boolean;
  hidden: boolean;
};

export type BoardElement = Placed &
  (
    | { type: "image"; imageId: string }
    | {
        type: "text";
        text: string;
        font: "serif" | "sans";
        fontSize: number;
        italic: boolean;
        align: "left" | "center" | "right";
        color: string;
      }
    | { type: "note"; text: string; color: string }
    | { type: "shape"; shape: "rectangle" | "ellipse"; color: string }
    | { type: "sticker"; sticker: string; color: string }
  );

export type BoardBackground = { color: string; pattern: "plain" | "dots" };

export type Board = {
  id: string;
  workspaceId: string;
  name: string;
  width: number;
  height: number;
  background: BoardBackground;
  createdAt: string;
  updatedAt: string;
  /** Back to front. */
  elements: BoardElement[];
};

export type Yearbook = { id: string; year: number; title: string; closing: string; createdAt: string };

export type Memory = {
  id: string;
  yearbookId: string;
  /** Like "2026-12-24". */
  date: string;
  title: string;
  note: string;
  category: string;
  imageId: string | null;
  /** A board this memory grew out of, if the user says so. */
  boardId: string | null;
  /** Shown in Year in Review. */
  highlight: boolean;
  createdAt: string;
};

/** Everything VOW saves. Saved and Basket are shared by all workspaces. */
export type Library = {
  workspaces: Workspace[];
  activeId: string;
  images: Record<string, ImageAsset>;
  saved: ImageEntry[];
  basket: ImageEntry[];
  groups: CollectionGroup[];
  collections: Collection[];
  boards: Board[];
  yearbooks: Yearbook[];
  memories: Memory[];
};
