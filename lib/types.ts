import type { FontName } from "./fonts.ts";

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
  /** Where to say that someone kept it, for sources that ask to be told. */
  downloadUrl?: string;
};

export type ImageEntry = { imageId: string; addedAt: string };

export type CollectionGroup = { id: string; workspaceId: string; name: string };

export type Collection = {
  id: string;
  workspaceId: string;
  groupId: string | null;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  /** In display order. */
  imageIds: string[];
  /** Its folder colour. Collections from before folders had colours get one from their id. */
  color?: string;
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
  /** The name someone gave it in Layers. */
  name?: string;
  /** The day this dream came true, like "2026-12-27". It gets a stamp. */
  cameTrue?: string;
};

export type { FontName };
/** Which part of a picture is kept, as shares of the whole picture from 0 to 1. */
export type Cut = { x: number; y: number; width: number; height: number };
export type FrameName = "none" | "print" | "polaroid" | "thin" | "arch" | "oval";
export type PaperName = "plain" | "dots" | "lined" | "grid" | "speckled";

/** Optional settings were added after the first boards were saved. Leaving one out means its default. */
export type BoardElement = Placed &
  (
    | {
        type: "image";
        imageId: string;
        frame?: FrameName;
        /** "fill" trims the photo to its box. "fit" shows all of it. */
        fit?: "fill" | "fit";
        /** Which part of a trimmed photo shows. x and y go from 0 to 1, zoom from 1. */
        crop?: { x: number; y: number; zoom: number };
        cut?: Cut;
      }
    | {
        type: "text";
        text: string;
        font: FontName;
        fontSize: number;
        italic: boolean;
        weight?: 400 | 600 | 700;
        lineHeight?: number;
        align: "left" | "center" | "right";
        color: string;
      }
    | { type: "note"; text: string; color: string; paper?: PaperName; font?: FontName }
    | {
        type: "shape";
        /** One of lib/shapes.ts. */
        shape: string;
        color: string;
        border?: { color: string; width: number };
        /** Rounded corners, for rectangles. */
        radius?: number;
      }
    | { type: "sticker"; sticker: string; color: string; cut?: Cut }
    | { type: "material"; material: string; color: string }
  );

export type BoardBackground = { color: string; pattern: PaperName };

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

/** Where something is stuck on an open spread. Everything is a percentage of the spread's width, so a taller page never moves it. */
export type Place = { id: string; x: number; y: number; width: number; rotation: number };

/** One line drawn with the pen. Points run x, y, x, y in thousandths of the spread's width. */
export type InkLine = { id: string; color: string; size: number; points: number[] };

/** One month of a Yearbook. Months only exist once someone writes in them. */
export type Chapter = {
  month: number;
  title: string;
  subtitle: string;
  reflection: string;
  paper: PaperName;
  /** How the pages look. Months without one get their own from the calendar. */
  look?: string;
  /** Only what someone has moved, in stacking order. The rest falls into place by itself. */
  places?: Place[];
  ink?: InkLine[];
  /** Positions are percentages of the left page. Past 100 across is the right page. */
  stickers: { id: string; sticker: string; color: string; x: number; y: number; rotation: number }[];
};

/** One entry in Year in Review. The words are its own, so editing them never changes the memory. */
export type ReviewItem = {
  id: string;
  section: string;
  title: string;
  text: string;
  memoryId: string | null;
  imageId: string | null;
};

export type Yearbook = {
  id: string;
  year: number;
  title: string;
  subtitle: string;
  coverId: string | null;
  closing: string;
  chapters: Chapter[];
  review: ReviewItem[];
  createdAt: string;
};

/** A row of a month's record. Everything but the category may be blank. Rows are kept in display order. */
export type Achievement = {
  id: string;
  yearbookId: string;
  month: number;
  category: string;
  title: string;
  note: string;
  /** Like "2026-12-24", or "" for no date. */
  date: string;
  imageId: string | null;
  memoryId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Memory = {
  id: string;
  yearbookId: string;
  /** Like "2026-12-24". */
  date: string;
  title: string;
  note: string;
  category: string;
  tags: string[];
  location: string;
  imageIds: string[];
  /** A board this memory grew out of, if the user says so. */
  boardId: string | null;
  /** One item on that board. */
  elementId: string | null;
  /** Starred by its owner. */
  highlight: boolean;
  createdAt: string;
};

/** Everything VOW saves. Saved is shared by all workspaces. */
/** `kept` is the day it came true. `asked` is when VOW last brought it up again. */
export type Vow = { id: string; text: string; createdAt: string; kept?: string; asked?: string };

export type Library = {
  workspaces: Workspace[];
  activeId: string;
  images: Record<string, ImageAsset>;
  saved: ImageEntry[];
  /** Images that are stickers someone made, newest first. Added later, so older data has none. */
  stickers?: string[];
  groups: CollectionGroup[];
  collections: Collection[];
  boards: Board[];
  yearbooks: Yearbook[];
  memories: Memory[];
  achievements: Achievement[];
  /** Promises to yourself, newest first. Added later, so older data has none. */
  vows?: Vow[];
};
