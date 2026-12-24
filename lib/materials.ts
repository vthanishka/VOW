import type { PaperName } from "./types.ts";

/**
 * Tape, paper scraps and page patterns, drawn as simple paths so the editor,
 * the previews and the Yearbook all show exactly the same thing.
 */
export type Part = { d: string; fill?: string; stroke?: string; strokeWidth?: number; opacity?: number };

export const MATERIALS = [
  { id: "tape", kind: "tape", label: "Plain tape", color: "#e8cfae", width: 0.3, height: 0.055 },
  { id: "striped", kind: "tape", label: "Striped tape", color: "#c98f86", width: 0.3, height: 0.055 },
  { id: "dotted", kind: "tape", label: "Dotted tape", color: "#754a35", width: 0.3, height: 0.055 },
  { id: "torn", kind: "paper", label: "Torn paper", color: "#f7efe2", width: 0.4, height: 0.28 },
  { id: "grid", kind: "paper", label: "Grid paper", color: "#fffdf9", width: 0.34, height: 0.42 },
  { id: "lined", kind: "paper", label: "Lined paper", color: "#fffdf9", width: 0.34, height: 0.42 },
  { id: "kraft", kind: "paper", label: "Kraft card", color: "#c9a27e", width: 0.36, height: 0.26 },
  { id: "ticket", kind: "paper", label: "Ticket", color: "#ecd9c0", width: 0.36, height: 0.16 },
] as const;

export const materialLabel = (id: string) => MATERIALS.find((m) => m.id === id)?.label ?? "Paper";

export const PAPERS: { id: PaperName; label: string }[] = [
  { id: "plain", label: "Plain" }, { id: "dots", label: "Dotted" }, { id: "lined", label: "Lined" },
  { id: "grid", label: "Grid" }, { id: "speckled", label: "Speckled" },
];

const n = (value: number) => Math.round(value * 10) / 10;

/** The same jagged line every time, so saved boards never change shape. */
function wobble(seed: number) {
  let state = seed;
  return () => (state = (state * 16807) % 2147483647) / 2147483647;
}

function tornEdge(width: number, height: number, sides: "short" | "all"): string {
  const random = wobble(sides === "all" ? 77 : 41);
  const step = sides === "all" ? Math.max(14, Math.min(width, height) / 14) : height / 7;
  const deep = sides === "all" ? step * 0.55 : height * 0.1;
  const points: [number, number][] = [];
  const line = (from: [number, number], to: [number, number], rough: boolean) => {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const count = rough ? Math.max(2, Math.round(length / step)) : 1;
    for (let i = 0; i < count; i++) {
      const t = i / count, inward = rough && i ? random() * deep : 0;
      const [dx, dy] = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
      points.push([from[0] + dx * length * t - dy * inward, from[1] + dy * length * t + dx * inward]);
    }
  };
  const all = sides === "all";
  line([0, 0], [width, 0], all);
  line([width, 0], [width, height], true);
  line([width, height], [0, height], all);
  line([0, height], [0, 0], true);
  return `M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join("L")}Z`;
}

function dots(width: number, height: number, gap: number, radius: number): string {
  let d = "";
  for (let y = gap / 2; y + radius <= height; y += gap) {
    for (let x = gap / 2; x + radius <= width; x += gap) d += `M${n(x - radius)} ${n(y)}a${radius} ${radius} 0 1 0 ${radius * 2} 0a${radius} ${radius} 0 1 0 ${-radius * 2} 0`;
  }
  return d;
}

function rows(width: number, height: number, gap: number, first = gap): string {
  let d = "";
  for (let y = first; y < height - 1; y += gap) d += `M0 ${n(y)}H${n(width)}`;
  return d;
}
function columns(width: number, height: number, gap: number): string {
  let d = "";
  for (let x = gap; x < width - 1; x += gap) d += `M${n(x)} 0V${n(height)}`;
  return d;
}
function specks(width: number, height: number): string {
  const random = wobble(1234);
  let d = "";
  for (let i = 0, count = Math.min(700, Math.round((width * height) / 3200)); i < count; i++) {
    const x = random() * (width - 8), y = random() * (height - 8);
    d += `M${n(x)} ${n(y)}l${n(1 + random() * 5)} ${n(random() * 4)}`;
  }
  return d;
}

const INK = "#b9a18f";

/** The marks printed on a page. */
export function paperParts(paper: PaperName, width: number, height: number, gap = 32): Part[] {
  switch (paper) {
    case "plain": return [];
    case "dots": return [{ d: dots(width, height, gap, 2.5), fill: INK }];
    case "lined": return [{ d: rows(width, height, gap * 1.4, gap * 2), stroke: INK, strokeWidth: 1.5, opacity: 0.7 }];
    case "grid": return [{ d: rows(width, height, gap) + columns(width, height, gap), stroke: INK, strokeWidth: 1, opacity: 0.55 }];
    case "speckled": return [{ d: specks(width, height), stroke: "#8d6b57", strokeWidth: 1.6, opacity: 0.45 }];
  }
}

export function materialParts(material: string, width: number, height: number, color: string): Part[] {
  const sheet = `M0 0H${n(width)}V${n(height)}H0Z`;
  switch (material) {
    case "tape": return [{ d: tornEdge(width, height, "short"), fill: color, opacity: 0.82 }];
    case "striped": {
      let stripes = "";
      const wide = height / 3;
      for (let x = height * 0.2; x < width - height * 0.4; x += wide * 2) stripes += `M${n(x)} 0h${n(wide)}V${n(height)}h${n(-wide)}Z`;
      return [{ d: tornEdge(width, height, "short"), fill: color, opacity: 0.85 }, { d: stripes, fill: "#fff", opacity: 0.4 }];
    }
    case "dotted": return [
      { d: tornEdge(width, height, "short"), fill: color, opacity: 0.88 },
      { d: dots(width, height, height / 2, Math.max(1, n(height / 11))), fill: "#fffaf2" },
    ];
    case "torn": return [{ d: tornEdge(width, height, "all"), fill: color }];
    case "grid": return [{ d: sheet, fill: color }, ...paperParts("grid", width, height, 26)];
    case "lined": return [
      { d: sheet, fill: color }, ...paperParts("lined", width, height, 30),
      { d: `M${n(width * 0.13)} 0V${n(height)}`, stroke: "#c98f86", strokeWidth: 1.5 },
    ];
    case "ticket": {
      const r = height / 6, cut = width * 0.74;
      return [
        { d: `M0 0H${n(cut - r)}a${n(r)} ${n(r)} 0 0 0 ${n(r * 2)} 0H${n(width)}V${n(height)}H${n(cut + r)}a${n(r)} ${n(r)} 0 0 0 ${n(-r * 2)} 0H0Z`, fill: color },
        { d: Array.from({ length: 6 }, (_, i) => `M${n(cut)} ${n(r * 1.4 + (i * (height - r * 2.8)) / 6)}v${n((height - r * 2.8) / 12)}`).join(""), stroke: "#754a35", strokeWidth: 2, opacity: 0.6 },
      ];
    }
    default: return [{ d: sheet, fill: color }];
  }
}
