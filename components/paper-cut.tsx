/**
 * Scissor-cut outlines around words, in hundredths of the letter size. Each one was traced round its
 * words set in the site's own fonts, so changing the words or the font needs a new outline.
 */
export const CUTS = {
  vow: { width: 248.5, d: "M107.5 -6.5L136.5 0L251.5 -5.5L264.5 4L264.5 20.5L252.5 30.5L226 100L177 103L159.5 69.5L142 94.5L118 104L95 101L77.5 89L65.5 66.5L52 99.5L29 103L-1.5 30L-13 20L-13 4.5L-2 -5L77.5 -5.5L88 .5Z" },
  dreams: { width: 523.6, d: "M9 -8.5L88 -8L101.5 4L101.5 22L195.5 19.5L217.5 35L240.5 20L241.5 1.5L256.5 -8.5L288.5 -5L295.5 20.5L517.5 20L537 31L543.5 52L537 89L514.5 105.5L363.5 107L347.5 101L322.5 107L301 97L287 106L232 107L210.5 95L202.5 70L193.5 72L187 96L172.5 106L13 106L-4 88L12.5 49L-8 16.5L-4 -1Z" },
  own: { width: 407, d: "M148 -9L168 -3.5L178.5 20.5L198.5 21L213.5 35L242.5 19.5L381 20.5L397.5 33L401 53.5L419 66L421 91L399.5 107L219.5 104L204.5 91L199 70L189.5 72L182.5 97L168.5 106L9 107L-11 95L-13.5 32.5L7.5 13L23 10.5L32.5 -5.5L72 -5.5L79 21L90 27.5L124.5 20.5L130 1.5Z" },
} as const;

/** Creased paper cut round some words. It sits behind them, inside a box with a line height of 1. */
export function PaperCut({ cut }: { cut: keyof typeof CUTS }) {
  const { width, d } = CUTS[cut];
  return (
    <svg className="paper-cut" viewBox={`-20 -20 ${width + 40} 140`} style={{ width: `${(width + 40) / 100}em` }} aria-hidden>
      <clipPath id={`cut-${cut}`}><path d={d} /></clipPath>
      <path className="paper-sheet" d={d} />
      <image href="/desk/paper.webp" x="-20" y="-20" width={width + 40} height="140" preserveAspectRatio="xMidYMid slice" clipPath={`url(#cut-${cut})`} />
      <path className="paper-edge" d={d} />
    </svg>
  );
}
