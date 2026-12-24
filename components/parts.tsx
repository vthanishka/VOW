import type { Part } from "@/lib/materials";

/** Draws tape, paper and patterns inside an SVG. */
export const Parts = ({ parts }: { parts: Part[] }) =>
  parts.map((p, i) => <path key={i} d={p.d} fill={p.fill ?? "none"} stroke={p.stroke} strokeWidth={p.strokeWidth} opacity={p.opacity} />);
