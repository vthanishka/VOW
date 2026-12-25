/** How a month's pages are printed. The patterns themselves are in yearbook.css. */
export const LOOKS = [
  { id: "graph", label: "Graph paper", title: "tiles" },
  { id: "pink-check", label: "Pink check", title: "hand" },
  { id: "gingham", label: "Blue gingham", title: "serif" },
  { id: "stripe", label: "Wine stripes", title: "tiles" },
  { id: "polka", label: "Polka dots", title: "serif" },
  { id: "denim", label: "Denim", title: "hand" },
  { id: "sky", label: "Sky dots", title: "tiles" },
  { id: "clean", label: "Clean white", title: "serif" },
] as const;

/** Every month starts with its own look, so turning a page always feels new. */
export const lookOf = (month: number, chosen?: string) => LOOKS.find((l) => l.id === chosen) ?? LOOKS[month % 7];

/** Real little things to leave on a page. */
export const OBJECTS = [
  { id: "coffee", label: "Coffee", width: 12 }, { id: "donut", label: "Donut", width: 10 }, { id: "konica", label: "Camera", width: 14 },
  { id: "pencil", label: "Pencil", width: 15 }, { id: "scissors", label: "Scissors", width: 13 }, { id: "clip", label: "Paper clip", width: 5 },
];
