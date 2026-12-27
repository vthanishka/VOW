/**
 * Scissor-cut outlines around words, in hundredths of the letter size. Each one was traced round its
 * words set in the site's own fonts, so changing the words or the font needs a new outline.
 */
export const CUTS = {
  vow: { width: 248.5, d: "M107.5 -6.5L136.5 0L251.5 -5.5L264.5 4L264.5 20.5L252.5 30.5L226 100L177 103L159.5 69.5L142 94.5L118 104L95 101L77.5 89L65.5 66.5L52 99.5L29 103L-1.5 30L-13 20L-13 4.5L-2 -5L77.5 -5.5L88 .5Z" },
  dreams: { width: 472.8, d: "M-10 27L-5.5 54.5L11.5 62L14.5 83.5L26.5 94.5L30.5 130L50.5 141.5L68 139L82 128L95.5 94.5L206.5 90.5L319 95.5L389.5 91.5L452.5 94.5L482 79.5L489 69L486.5 58L477 53.5L474.5 24L466.5 15.5L284 20.5L281.5 -7L276.5 -14.5L265 -19L249.5 -12.5L240.5 18L228 25.5L187.5 20.5L174.5 11.5L161.5 18.5L90 16.5L87.5 0.5L81.5 -6.5L51.5 -8L39.5 -18.5L23.5 -19L0.5 -2.5Z" },
  own: { width: 341, d: "M-12.5 30.5L-6.5 80L10 93.5L88 95.5L160.5 90L194 94.5L333 93.5L343.5 90L350 78L343.5 62.5L322 53L320.5 28.5L310.5 18.5L279.5 18.5L266.5 13.5L253 21.5L214.5 21.5L197.5 16.5L181 24.5L160.5 24.5L141.5 20.5L123.5 3L112.5 -0.5L98.5 6.5L95 18L60 19.5L56 -8L41.5 -18.5L25.5 -14L17 0L0.5 4Z" },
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
