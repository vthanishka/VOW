/**
 * Scissor-cut outlines around words, in hundredths of the letter size. Each one was traced round its
 * words set in the site's own fonts, so changing the words or the font needs a new outline.
 */
export const CUTS = {
  vow: { width: 201.3, d: "M-12.5 7.5L-12.5 18.5L-3.5 27L17 92.5L28.5 100.5L42.5 92.5L62.5 92.5L82.5 100.5L109.5 92.5L130 92.5L141.5 100.5L181 100L188.5 93L206.5 26.5L218 16L215.5 4.5L205.5 -0.5L-1 -0.5Z" },
  dreams: { width: 462, d: "M476.5 41L468.5 28L454.5 22.5L263.5 22.5L262.5 2.5L251.5 -5L226.5 -2.5L222.5 22.5L205.5 29L185.5 29L173 22.5L89.5 22.5L88.5 7.5L81.5 0.5L15.5 -0.5L7.5 2.5L2.5 10.5L4 20.5L11 26.5L12 57.5L-5 89.5L7 99.5L142.5 99.5L152.5 94L161.5 72L181.5 72L186 92L201 100.5L442 100.5L455 96.5L464 87.5L467.5 59L474.5 53Z" },
  own: { width: 383.8, d: "M-10.5 79L-7.5 93.5L5.5 100.5L146.5 99.5L154 94L163.5 70.5L183.5 70.5L188.5 90.5L206.5 100.5L367.5 100.5L377 97L385.5 83.5L382 69L369.5 61.5L367.5 34L356.5 23.5L223 22.5L206.5 29L186.5 29L177 23L154 22.5L149.5 4.5L134.5 -1.5L120.5 7L117.5 22.5L73.5 24.5L72.5 2.5L61.5 -5L40 -4.5L31.5 8L13 13.5L8.5 23.5L-1.5 31.5Z" },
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
