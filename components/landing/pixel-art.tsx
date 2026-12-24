/** Tiny pictures drawn one square at a time: each letter is a colour, and a dot is empty. */
const PICTURES = {
  cursor: ["k...........", "kk..........", "kwk.........", "kwwk........", "kwwwk.......", "kwwwwk......", "kwwwwwk.....", "kwwwwwwk....", "kwwwwwwwk...", "kwwwwwwwwk..", "kwwwwwkkkkk.", "kwwkwwk.....", "kwk.kwwk....", "kk..kwwk....", "k....kwwk...", ".....kwwk...", "......kk...."],
  heart: ["..kkk...kkk..", ".krrrk.krrrk.", "krwwrrkrrrrrk", "krwrrrrrrrrrk", "krrrrrrrrrrrk", "krrrrrrrrrrdk", ".krrrrrrrrdk.", "..krrrrrrdk..", "...krrrrdk...", "....krrdk....", ".....kdk.....", "......k......"],
  star: ["......k......", ".....kyk.....", ".....kyk.....", "....kwyyk....", "kkkkkwyykkkkk", "kywwwyyyyyyyk", ".kyyyyyyyyok.", "..kyyyyyyok..", "...kyyyyok...", "..kyyyyyyok..", "..kyyokyyok..", ".kyokk.kkyok.", ".kkk.....kkk."],
} as const;
const COLOURS: Record<string, string> = { k: "#2b1a16", w: "#ffffff", r: "#e2264d", d: "#a30f2d", y: "#ffd84d", o: "#e8a51e" };

export function PixelArt({ picture }: { picture: keyof typeof PICTURES }) {
  const rows = PICTURES[picture];
  return (
    <svg className={`pixel pixel-${picture}`} viewBox={`0 0 ${rows[0].length} ${rows.length}`} shapeRendering="crispEdges" aria-hidden>
      {rows.flatMap((row, y) => [...row].map((c, x) => c !== "." && <rect key={`${x}-${y}`} x={x} y={y} width="1.02" height="1.02" fill={COLOURS[c]} />))}
    </svg>
  );
}
