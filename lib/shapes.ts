/** Shapes for boards. "rectangle" and "ellipse" are drawn directly, the rest are paths in a 100 by 100 box that stretch to fit. */
const n = (value: number) => Math.round(value * 100) / 100;
const at = (angle: number, radius: number) => `${n(50 + Math.sin(angle) * radius)} ${n(50 - Math.cos(angle) * radius)}`;

/** Points that go out and in, round a circle. */
function star(points: number, inner: number): string {
  return `M${Array.from({ length: points * 2 }, (_, i) => at((i * Math.PI) / points, i % 2 ? inner : 48)).join("L")}Z`;
}
/** Round bumps along a circle, like a biscuit or a flower. */
function scallop(bumps: number, radius: number): string {
  const step = (Math.PI * 2) / bumps, bump = n(Math.sin(step / 2) * radius * 1.04);
  return `M${at(0, radius)}${Array.from({ length: bumps }, (_, i) => `A${bump} ${bump} 0 0 1 ${at((i + 1) * step, radius)}`).join("")}Z`;
}

export const SHAPES: { id: string; label: string; path?: string }[] = [
  { id: "rectangle", label: "Rectangle" },
  { id: "ellipse", label: "Circle" },
  { id: "heart", label: "Heart", path: "M50 92C18 68 3 51 3 31 3 16 14 6 27 6c10 0 18 5 23 14C55 11 63 6 73 6c13 0 24 10 24 25 0 20-15 37-47 61Z" },
  { id: "sparkle", label: "Sparkle", path: "M50 2c4 30 18 44 48 48-30 4-44 18-48 48-4-30-18-44-48-48 30-4 44-18 48-48Z" },
  { id: "star", label: "Star", path: star(5, 21) },
  { id: "flower", label: "Flower", path: scallop(6, 33) },
  { id: "scallop", label: "Scalloped circle", path: scallop(14, 42) },
  { id: "burst", label: "Burst", path: star(16, 37) },
  { id: "arch", label: "Arch", path: "M8 98V44a42 42 0 0 1 84 0v54Z" },
  { id: "blob", label: "Blob", path: "M58 5c20 1 37 14 38 33 1 15-9 20-8 34 1 16-14 25-31 23-14-2-20-9-33-9C9 86 2 73 4 59c2-12 11-16 13-28C20 14 38 4 58 5Z" },
  { id: "cloud", label: "Cloud", path: "M25 80C1 80-1 50 21 48 20 21 57 14 66 38c23-6 34 12 26 27-4 10-12 15-22 15Z" },
  { id: "bubble", label: "Speech bubble", path: "M50 8c27 0 46 15 46 35S77 78 50 78c-5 0-10 0-15-2L14 92l4-24C9 62 4 53 4 43 4 23 23 8 50 8Z" },
  { id: "ticket", label: "Ticket", path: "M3 22h94v18a10 10 0 0 0 0 20v18H3V60a10 10 0 0 0 0-20Z" },
  { id: "moon", label: "Moon", path: "M64 4A47 47 0 1 0 96 68 38 38 0 0 1 64 4Z" },
  { id: "ring", label: "Ring", path: "M50 3a47 47 0 1 0 .1 0ZM50 22a28 28 0 1 1-.1 0Z" },
  { id: "lightning", label: "Lightning", path: "M60 2 16 56h26L34 98l50-58H56Z" },
  { id: "arrow", label: "Curvy arrow", path: "M4 74C16 34 46 20 72 28L66 10l31 28-35 23 5-19C46 36 26 46 15 80Z" },
  { id: "wave", label: "Wave", path: "M2 42c12-20 24-20 36 0s18 14 26 0 22-20 34 0v18c-12-20-24-20-34 0s-18 14-26 0-24-20-36 0Z" },
];
export const shapePath = (id: string) => SHAPES.find((s) => s.id === id)?.path;
export const shapeLabel = (id: string) => SHAPES.find((s) => s.id === id)?.label ?? "Shape";
