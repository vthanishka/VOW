/** Fonts for words on boards. app/fonts.ts loads them, and only the ones in use are downloaded. The site itself uses the first three. */
export const FONTS = [
  { id: "serif", label: "Elegant", sample: "A lovely title", generic: "serif" },
  { id: "sans", label: "Simple", sample: "Write a few words here.", generic: "sans-serif" },
  { id: "hand", label: "Handwritten", sample: "written by hand", generic: "cursive" },
  { id: "editorial", label: "Editorial", sample: "main character", generic: "serif" },
  { id: "script", label: "Coquette", sample: "forever & always", generic: "cursive" },
  { id: "bubble", label: "Bubbly", sample: "good vibes", generic: "sans-serif" },
  { id: "retro", label: "Retro", sample: "Golden hour", generic: "serif" },
  { id: "poster", label: "Poster", sample: "DREAM BIG", generic: "sans-serif" },
  { id: "typewriter", label: "Typewriter", sample: "dear future me,", generic: "monospace" },
  { id: "scribble", label: "Scribble", sample: "it's all happening", generic: "cursive" },
  { id: "wide", label: "Y2K", sample: "that girl", generic: "sans-serif" },
  { id: "gothic", label: "Old English", sample: "Angel", generic: "serif" },
  { id: "neon", label: "Neon lines", sample: "TONIGHT", generic: "sans-serif" },
] as const;
export type FontName = (typeof FONTS)[number]["id"];
