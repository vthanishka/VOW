import { rememberImages } from "./collecting.ts";
import { createBoard } from "./boards.ts";
import { starterAsset, STARTER_PHOTOS } from "./images/starter-photos.ts";
import { MAX_NAME_LENGTH, UserError } from "./names.ts";
import { photoSticker } from "./stickers.ts";
import type { Board, BoardBackground, BoardElement, FontName, FrameName, ImageAsset, Library, PaperName } from "./types.ts";

/**
 * Boards to start from. Every one is made of ordinary things, so all of it can be
 * moved, changed or swapped. Loaded only when someone makes a board, as it brings the starter photos with it.
 */

export type Template = { id: string; name: string; about: string; width: number; height: number; background: BoardBackground; elements: BoardElement[] };

type Placed = Omit<BoardElement, "type">;
const at = (x: number, y: number, width: number, height: number, rotation = 0): Placed =>
  ({ id: "", x, y, width, height, rotation, opacity: 1, locked: false, hidden: false });

/** A starter photo, by its name in lib/images/starter-photos.ts. */
const photo = (id: string, x: number, y: number, width: number, height: number, frame: FrameName = "none", rotation = 0): BoardElement =>
  ({ ...at(x, y, width, height, rotation), type: "image", imageId: `starter:${id}`, frame });

const LINE_HEIGHT = 1.2;
/** Lines are broken by hand, so a text's height is known without measuring it. */
function words(text: string, font: FontName, fontSize: number, x: number, y: number, width: number, color: string,
  { align = "center", rotation = 0, italic = false, weight, lineHeight = LINE_HEIGHT }: { align?: "left" | "center" | "right"; rotation?: number; italic?: boolean; weight?: 400 | 600 | 700; lineHeight?: number } = {}): BoardElement {
  const height = text.split("\n").length * fontSize * lineHeight;
  return { ...at(x, y, width, height, rotation), type: "text", text, font, fontSize, italic, align, color, ...(weight && { weight }), ...(lineHeight !== LINE_HEIGHT && { lineHeight }) };
}
const note = (text: string, x: number, y: number, width: number, height: number, color: string, rotation = 0, paper: PaperName = "plain", font: FontName = "hand"): BoardElement =>
  ({ ...at(x, y, width, height, rotation), type: "note", text, color, paper, font });
function sticker(id: string, x: number, y: number, width: number, rotation = 0): BoardElement {
  const { width: w, height: h } = photoSticker(id)!;
  return { ...at(x, y, width, Math.round((width * h) / w), rotation), type: "sticker", sticker: id, color: "#ffffff" };
}
const paper = (material: string, x: number, y: number, width: number, height: number, color: string, rotation = 0): BoardElement =>
  ({ ...at(x, y, width, height, rotation), type: "material", material, color });
const tape = (x: number, y: number, width: number, color: string, rotation = 0, material = "tape") => paper(material, x, y, width, 42, color, rotation);
const shape = (name: string, x: number, y: number, width: number, height: number, color: string, rotation = 0): BoardElement =>
  ({ ...at(x, y, width, height, rotation), type: "shape", shape: name, color });

const WINE = "#8e1230", DARK = "#3d0a1a", BLUE = "#b4cdf6", PINK = "#ffa9cb", BLUSH = "#fbd9e3", WHITE = "#ffffff", BUTTER = "#ffdf6b", COCOA = "#493024";

/** From October on, people are dreaming about next year. */
export const dreamYear = (now = new Date()) => now.getFullYear() + (now.getMonth() >= 9 ? 1 : 0);

export function templates(year = dreamYear()): Template[] {
  return ([
    {
      id: "year", name: `My ${year}`, about: "A bit of everything you want this year", width: 1080, height: 1350, background: { color: BLUSH, pattern: "grid" },
      elements: [
        paper("torn", 60, 60, 960, 330, WHITE, -1.5),
        words(String(year), "editorial", 330, 90, 10, 900, WINE),
        words("my", "script", 150, 60, 30, 260, DARK, { rotation: -8 }),
        photo("hot-air-balloon-over-cappadocia", 60, 400, 460, 500, "polaroid", -4),
        photo("sparkler-up-close", 560, 370, 460, 350, "print", 3),
        photo("jumping-for-joy-on-the-beach", 590, 690, 390, 390, "print", -3),
        photo("peonies-and-a-good-book", 90, 900, 420, 330, "print", 3),
        tape(200, 385, 190, BLUE, -6, "striped"), tape(700, 350, 190, PINK, 4),
        note("This year I will…\n\n1.\n2.\n3.", 470, 1020, 320, 262, BLUE, -4, "lined"),
        sticker("disco", 850, 40, 190, 6), sticker("cherries", 850, 1080, 150, 8), sticker("gold-star", 30, 820, 130, -12),
      ],
    },
    {
      id: "trip", name: "Dream trip", about: "The places on your list", width: 1920, height: 1080, background: { color: "#dfe9fd", pattern: "plain" },
      elements: [
        photo("santorini-terrace-with-pink-flowers", 70, 90, 760, 560, "print", -2),
        photo("sunset-through-the-plane-window", 1390, 60, 380, 560, "arch", 3),
        photo("positano-at-golden-hour", 960, 80, 380, 440, "polaroid", 4),
        paper("kraft", 540, 560, 760, 330, "#e9d3b8", -2),
        words("take me there", "script", 126, 540, 610, 740, WINE, { rotation: -2 }),
        words("PASSPORT READY, BAGS HALF PACKED", "typewriter", 30, 560, 790, 700, COCOA, { rotation: -2 }),
        photo("croissant-and-black-coffee", 120, 640, 380, 340, "print", 4),
        photo("eiffel-tower-on-a-hazy-evening", 1290, 640, 540, 370, "print", -3),
        paper("ticket", 60, 40, 330, 140, PINK, -8),
        words("one way, please", "hand", 42, 72, 84, 230, WINE, { rotation: -8 }),
        tape(380, 72, 200, BUTTER, 3), tape(1470, 625, 180, PINK, -4, "striped"),
        note("Pack:\nsunglasses\nfilm camera\nthat dress", 900, 840, 270, 210, WHITE, 4, "lined"),
        sticker("camera", 1180, 440, 210, 8), sticker("butterfly", 760, 440, 150, 12), sticker("daisy", 480, 900, 170, -10),
      ],
    },
    {
      id: "glow", name: "Glow up", about: "Soft habits, big main character energy", width: 1080, height: 1350, background: { color: "#fff5f8", pattern: "dots" },
      elements: [
        shape("blob", 330, 330, 720, 700, BLUSH, 10),
        photo("long-lavender-hair", 330, 280, 420, 640, "arch"),
        words("glow", "editorial", 300, 30, 0, 640, WINE, { italic: true, lineHeight: 1.3 }),
        words("up", "editorial", 300, 640, 120, 400, WINE, { italic: true, lineHeight: 1.3 }),
        photo("fruit-water-in-jars", 40, 460, 330, 260, "print", -5),
        photo("a-morning-run", 710, 520, 330, 300, "polaroid", 5),
        photo("makeup-brushes-in-a-tray", 60, 830, 370, 290, "print", 4),
        photo("candle-in-both-hands", 690, 890, 340, 300, "print", -4),
        tape(120, 440, 160, BLUE, -8), tape(780, 870, 160, PINK, 5, "striped"),
        note("little rituals\n\nwater first\nsunscreen, always\nbed by eleven", 380, 960, 320, 270, BLUE, -2, "plain"),
        words("she remembered who she was", "script", 62, 90, 1240, 900, DARK),
        sticker("lipstick", 45, 700, 80, -12), sticker("perfume", 950, 1060, 100, 9), sticker("rose", 560, 830, 230, -14),
      ],
    },
    {
      id: "home", name: "Dream home", about: "Rooms you can already picture", width: 1350, height: 1080, background: { color: "#e6ebf4", pattern: "plain" },
      elements: [
        photo("pink-sofa", 60, 60, 640, 500, "thin"),
        photo("white-studio-bedroom", 740, 60, 550, 370, "none"),
        paper("grid", 640, 380, 420, 360, WHITE, -3),
        words("home\nis a feeling", "serif", 70, 640, 420, 420, WINE, { rotation: -3, italic: true, lineHeight: 1.1 }),
        words("(and a very good sofa)", "hand", 40, 660, 625, 380, COCOA, { rotation: -3 }),
        photo("piano-in-a-sunny-room", 60, 600, 400, 420, "print", -2),
        photo("wild-stems-in-a-jar", 1030, 460, 270, 340, "arch"),
        photo("bookshelves-and-a-blue-couch", 490, 750, 430, 290, "print", 2),
        photo("coffee-by-the-cafe-window", 960, 770, 250, 270, "polaroid", 5),
        shape("ellipse", 1215, 850, 90, 90, BLUSH), shape("ellipse", 1215, 940, 90, 90, "#c98f86"), shape("ellipse", 1255, 895, 90, 90, BLUE),
        tape(180, 580, 180, BLUE, -5), tape(610, 732, 180, PINK, 3, "striped"),
        sticker("marigold", 985, 345, 120, 10), sticker("latte", 400, 930, 140, -8),
      ],
    },
    {
      id: "career", name: "Career era", about: "The desk, the title, the coffee", width: 1080, height: 1350, background: { color: WINE, pattern: "plain" },
      elements: [
        paper("grid", 70, 90, 940, 1170, WHITE, -1),
        photo("marble-desk-flatlay", 110, 120, 540, 400, "print", -3),
        photo("new-york-at-lilac-hour", 640, 260, 360, 400, "polaroid", 4),
        words("CAREER", "poster", 300, 100, 550, 760, WINE, { align: "left", lineHeight: 1 }),
        words("era", "script", 230, 640, 630, 400, DARK, { rotation: -6 }),
        photo("heels-on-green-velvet", 110, 850, 350, 340, "print", 3),
        photo("laptop-coffee-and-roses", 640, 910, 370, 290, "print", -3),
        note("In this era I:\n\nask for more\nrest without guilt\nsign the offer", 390, 890, 300, 262, PINK, -4, "lined"),
        tape(300, 100, 190, BLUE, 4, "striped"), tape(740, 245, 180, BUTTER, -5),
        paper("ticket", 700, 120, 300, 130, BLUE, 6), words("out of office", "typewriter", 28, 712, 165, 210, DARK, { rotation: 6 }),
        sticker("latte", 60, 1130, 190, -8), sticker("heels", 850, 1120, 180, 8), sticker("gold-star", 500, 1120, 130, 12),
      ],
    },
    {
      id: "study", name: "Study goals", about: "For the grades and the nice stationery", width: 1240, height: 1240, background: { color: BLUE, pattern: "grid" },
      elements: [
        paper("lined", 90, 80, 700, 860, WHITE, -2),
        words("study now,\nbrag later", "retro", 92, 170, 130, 600, WINE, { align: "left", rotation: -2, lineHeight: 1.15 }),
        note("This term\n\n☐\n☐\n☐\n☐", 190, 380, 330, 300, BLUSH, -4, "plain"),
        photo("pink-desk", 740, 70, 430, 350, "print", 4),
        photo("old-books-and-white-flowers", 560, 390, 440, 360, "print", -4),
        photo("a-hall-of-graduates", 830, 720, 350, 420, "polaroid", 4),
        photo("shelves-of-books", 90, 760, 380, 390, "polaroid", -4),
        photo("croissant-and-latte", 460, 800, 400, 320, "print", 3),
        tape(850, 50, 190, BUTTER, 5), tape(680, 372, 180, PINK, -6, "striped"), tape(190, 742, 180, WHITE, 3),
        words("future me says thank you", "scribble", 72, 300, 1130, 780, DARK, { rotation: -2 }),
        sticker("headphones", 990, 400, 190, 10), sticker("matcha", 480, 660, 110, -7), sticker("tulip", 60, 1070, 210, -6),
      ],
    },
    {
      id: "love", name: "Self-love", about: "Gentle reminders, all for you", width: 1080, height: 1350, background: { color: "#ffdbe6", pattern: "plain" },
      elements: [
        shape("heart", 110, 170, 860, 860, WINE),
        photo("polka-dots-and-sunshine", 330, 260, 420, 560, "oval"),
        photo("arms-full-of-tulips", 40, 640, 380, 440, "polaroid", -6),
        photo("brunch-tray-in-bed", 660, 690, 380, 320, "print", 5),
        paper("torn", 60, 50, 700, 190, WHITE, -2),
        words("be so good to you", "script", 98, 70, 85, 680, WINE, { rotation: -2 }),
        photo("walking-into-a-pastel-sunset", 380, 960, 420, 320, "print", -2),
        note("I am proud of me for", 770, 1040, 260, 230, BLUE, 4, "lined"),
        tape(130, 615, 170, BLUE, -10, "striped"), tape(780, 670, 170, BUTTER, 8), tape(500, 942, 170, PINK, -3),
        sticker("heart-balloon", 800, 60, 230, 8), sticker("teddy", 90, 1080, 230, -6), sticker("strawberry", 60, 320, 130, -14), sticker("butterfly", 760, 400, 170, 12),
      ],
    },
    {
      id: "bestie", name: "Bestie board", about: "Plans for you and your person", width: 1350, height: 1080, background: { color: "#ffeaa3", pattern: "grid" },
      elements: [
        photo("best-friends-in-sunglasses", 60, 70, 600, 460, "print", -3),
        photo("two-spritzes-in-the-sun", 880, 60, 410, 400, "polaroid", 4),
        paper("torn", 380, 430, 620, 260, PINK, 2),
        words("us, always", "bubble", 110, 390, 478, 600, WINE, { rotation: 2, lineHeight: 1.4 }),
        photo("friends-dancing-at-sunset", 60, 600, 430, 400, "polaroid", 3),
        photo("a-handful-of-instant-prints", 830, 660, 460, 350, "print", -3),
        note("Bestie bucket list\n\n☐ girls’ trip\n☐ matching jhumkas\n☐ sunrise drive", 510, 700, 330, 290, BLUE, -3, "plain"),
        tape(270, 50, 200, BLUE, 4, "striped"), tape(1000, 40, 180, WINE, -5, "dotted"), tape(960, 640, 180, BUTTER, -4), tape(180, 580, 170, PINK, 5),
        sticker("jhumka", 700, 70, 150, 8), sticker("vinyl", 640, 240, 200, -8), sticker("cherries", 1130, 470, 110, 10), sticker("donut", 440, 930, 130, -10),
      ],
    },
    {
      id: "phone", name: "Lock screen dreams", about: "Made to be your phone wallpaper", width: 1080, height: 2340, background: { color: "#cfe0fc", pattern: "plain" },
      elements: [
        photo("walking-into-a-pastel-sunset", 0, 0, 1080, 1000),
        paper("torn", -60, 900, 1200, 240, "#cfe0fc"),
        photo("palms-in-a-pink-sunset", 70, 1030, 480, 560, "polaroid", -5),
        photo("soft-pink-hyacinth", 540, 1110, 470, 380, "print", 4),
        photo("pancake-with-rose-petals", 560, 1500, 430, 470, "polaroid", 5),
        photo("rings-against-pink-blossom", 80, 1610, 470, 370, "print", 3),
        tape(200, 1010, 190, PINK, -8, "striped"), tape(690, 1090, 180, WHITE, 6),
        words("it’s all coming", "script", 150, 60, 1990, 960, WINE),
        words("one small brave thing at a time", "hand", 50, 90, 2170, 900, DARK),
        sticker("butterfly", 430, 920, 220, -10), sticker("rose", 390, 1500, 260, -16), sticker("disco", 830, 930, 170, 6), sticker("cherries", 70, 1900, 110, -10),
      ],
    },
  ] satisfies Template[]).map((t) => ({ ...t, elements: t.elements.map((e, i) => ({ ...e, id: `${t.id}-${i}` })) }));
}

const photos = new Map(STARTER_PHOTOS.map((p) => [`starter:${p.id}`, p]));
export const templateImages = (template: Template): Record<string, ImageAsset> =>
  Object.fromEntries(template.elements.flatMap((e) => (e.type === "image" && photos.has(e.imageId) ? [[e.imageId, starterAsset(photos.get(e.imageId)!)]] : [])));

/** The way BoardPreview likes it. */
export const templateBoard = (template: Template): Board => ({ ...template, workspaceId: "", createdAt: "", updatedAt: "" });

/** Makes a board from a template. Without a name of its own it takes the template's, with a number if that's used. */
export function createFromTemplate(library: Library, id: string, typed: string): Library {
  const template = templates().find((t) => t.id === id);
  if (!template) throw new UserError("That template isn’t here any more. Choose another one.");
  let name = typed.trim();
  if (!name) {
    const taken = new Set(library.boards.filter((b) => b.workspaceId === library.activeId).map((b) => b.name.toLowerCase()));
    name = template.name;
    for (let n = 2; taken.has(name.toLowerCase()); n++) name = `${template.name.slice(0, MAX_NAME_LENGTH - 5)} ${n}`;
  }
  const next = createBoard(library, name, template.width, template.height), made = next.boards[next.boards.length - 1];
  const elements = template.elements.map((e) => ({ ...e, id: crypto.randomUUID() }));
  return {
    ...next, images: rememberImages(next, Object.values(templateImages(template))),
    boards: next.boards.map((b) => (b === made ? { ...b, background: template.background, elements } : b)),
  };
}
