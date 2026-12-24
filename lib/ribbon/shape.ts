/**
 * The ribbon's path. One strip of fabric, described by a line of points from
 * its tail to its tip, is pulled along the letters V, O and W like the ink of a
 * pen. The tip leads, and the tail arrives as the word is finished.
 */

export const POINTS = 960;
/** Seconds until the word is complete. */
export const FORMED_AT = 5.8;
/** The finished word fits inside this box, in ribbon units, centred on 0,0. */
export const WORD = { width: 11.1, height: 3.5 };

type Point = [x: number, y: number, z: number];

/** Written in one stroke. z lifts one part of the ribbon over another where they cross. */
const LETTERS: Point[] = ([
  // V, arriving on a long wave
  [-4.75, 0.12, 0.1], [-4.55, 0.55, 0.1], [-4.18, 0.95, 0.08], [-3.72, 1.08, 0.06], [-3.34, 0.86, 0.05],
  [-3.06, 0.3, 0.05], [-2.84, -0.35, 0.05], [-2.62, -0.9, 0.05], [-2.34, -1.13, 0.06],
  [-2.06, -0.88, 0.08], [-1.84, -0.25, 0.1], [-1.64, 0.4, 0.1], [-1.4, 0.88, 0.05], [-1.08, 1.0, -0.02],
  // O, once around
  [-0.72, 0.84, -0.08], [-0.34, 0.88, -0.13], [0.06, 1.05, -0.15], [0.52, 0.92, -0.12], [0.82, 0.38, -0.04], [0.82, -0.32, 0.04],
  [0.5, -0.92, 0.08], [-0.02, -1.14, 0.1], [-0.52, -0.9, 0.14], [-0.78, -0.3, 0.2], [-0.7, 0.42, 0.28],
  [-0.32, 0.98, 0.34], [0.14, 1.14, 0.36], [0.56, 0.9, 0.32], [0.94, 0.72, 0.24],
  // W, leaving on a rising wave
  [1.3, 0.92, 0.16], [1.6, 0.86, 0.1], [1.82, 0.4, 0.06], [1.96, -0.25, 0.05], [2.12, -0.84, 0.05], [2.4, -1.12, 0.05],
  [2.68, -0.86, 0.06], [2.86, -0.28, 0.08], [3.04, 0.24, 0.1], [3.28, 0.36, 0.1], [3.44, -0.06, 0.08],
  [3.56, -0.6, 0.06], [3.76, -1.06, 0.05], [4.04, -1.06, 0.05], [4.28, -0.56, 0.06], [4.48, 0.1, 0.08],
  [4.74, 0.78, 0.1], [5.14, 1.2, 0.1], [5.62, 1.16, 0.08], [5.98, 0.8, 0.06],
] as Point[]).map(([x, y, z]) => [x + 0.2 * y, y * 1.16, z]);

function spline(points: Point[], i: number, t: number): Point {
  const at = (k: number) => points[Math.max(0, Math.min(points.length - 1, k))];
  const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
  const mix = (k: 0 | 1 | 2) =>
    0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
      (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
  return [mix(0), mix(1), mix(2)];
}

/** Points evenly spaced along the lettering, so the fabric never looks stretched. */
function evenlySpaced(points: Point[], count: number): Float32Array {
  const dense: Point[] = [];
  for (let i = 0; i < points.length - 1; i++) for (let s = 0; s < 40; s++) dense.push(spline(points, i, s / 40));
  dense.push(points[points.length - 1]);
  const lengths = [0];
  for (let i = 1; i < dense.length; i++) {
    lengths.push(lengths[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
  }
  const out = new Float32Array(count * 3);
  for (let n = 0, j = 1; n < count; n++) {
    const target = (n / (count - 1)) * lengths[lengths.length - 1];
    while (j < dense.length - 1 && lengths[j] < target) j++;
    const f = (target - lengths[j - 1]) / (lengths[j] - lengths[j - 1] || 1);
    for (let k = 0; k < 3; k++) out[n * 3 + k] = dense[j - 1][k] + (dense[j][k] - dense[j - 1][k]) * f;
  }
  return out;
}

/** Averages neighbouring points, which rounds off any leftover corners. */
function soften(line: Float32Array, reach: number): Float32Array {
  const out = line.slice();
  for (let i = 1; i < POINTS - 1; i++) {
    const r = Math.min(reach, i, POINTS - 1 - i);
    for (let k = 0; k < 3; k++) {
      let sum = 0;
      for (let j = -r; j <= r; j++) sum += line[(i + j) * 3 + k];
      out[i * 3 + k] = sum / (2 * r + 1);
    }
  }
  return out;
}

const word = soften(soften(evenlySpaced(LETTERS, POINTS), 7), 7);
// Centre the word on 0,0.
{
  let min = Infinity, max = -Infinity;
  for (let i = 0; i < POINTS; i++) { min = Math.min(min, word[i * 3]); max = Math.max(max, word[i * 3]); }
  for (let i = 0; i < POINTS; i++) word[i * 3] -= (min + max) / 2;
}

/**
 * How far the finished ribbon turns away from us at each point. Like a pen, it
 * is broad on the way down and thin on the way up and across.
 */
const wordTwist = new Float32Array(POINTS);
{
  const wanted = Array.from({ length: POINTS }, (_, i) => {
    const a = Math.max(0, i - 1) * 3, b = Math.min(POINTS - 1, i + 1) * 3;
    const down = -(word[b + 1] - word[a + 1]) / (Math.hypot(word[b] - word[a], word[b + 1] - word[a + 1]) || 1);
    return 0.92 * (1 - Math.max(0, Math.min(1, (down + 0.45) / 1.2)));
  });
  const reach = 22;
  for (let i = 0; i < POINTS; i++) {
    let sum = 0, n = 0;
    for (let k = Math.max(0, i - reach); k <= Math.min(POINTS - 1, i + reach); k++) { sum += wanted[k]; n++; }
    wordTwist[i] = sum / n + 0.16 * Math.sin((i / POINTS) * 29);
  }
}

const smooth = (x: number) => {
  const t = Math.max(0, Math.min(1, x));
  return t * t * t * (t * (6 * t - 15) + 10);
};

/** How far apart neighbouring points are along the ribbon. */
const SPACING = Math.hypot(word[3] - word[0], word[4] - word[1]);
/** How many points of the way the tip has already gone when it first comes into view. */
const HEAD_START = 1.6 / SPACING;
/** The direction the word begins in, so the ribbon flows into it without a corner. */
const ENTRY = Math.atan2(word[31] - word[1], word[30] - word[0]);

/** The gentle wave the ribbon follows before it reaches the V, from the nearest point outwards. */
const approach = new Float32Array(POINTS * 3);
{
  let x = word[0], y = word[1];
  for (let i = 0; i < POINTS; i++) {
    const far = (i + 1) * SPACING;
    const angle = ENTRY * Math.cos(far * 1.15) * Math.exp(-far * 0.12);
    x -= Math.cos(angle) * SPACING;
    y -= Math.sin(angle) * SPACING;
    approach.set([x, y, word[2]], i * 3);
  }
}

/** Sets off gently and slows as it finishes, but never crawls. */
const progress = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return 0.45 * x + 0.55 * x * x * (3 - 2 * x);
};

/**
 * Fills `position` (x, y, z) and `twist` (radians) for a moment in time.
 * `still` gives the finished word with no movement.
 */
export function shapeAt(time: number, position: Float32Array, twist: Float32Array, still = false) {
  const journey = POINTS - 1 + HEAD_START;
  // How many points short of its final place the ribbon still is.
  const short = still ? 0 : journey * (1 - progress(time / FORMED_AT));
  const settled = still ? 1 : smooth((time - FORMED_AT + 1.2) / 1.8);
  for (let i = 0; i < POINTS; i++) {
    const at = i - short;
    const from = Math.floor(at), f = at - from;
    const o = i * 3;
    for (let k = 0; k < 3; k++) {
      const a = pathAt(from, k), b = pathAt(from + 1, k);
      position[o + k] = a + (b - a) * f;
    }
    // Loose cloth ripples as it is pulled, then lies still.
    const u = i / (POINTS - 1);
    const ripple = still ? 0 : (1 - settled) * 0.05 + settled * 0.02;
    position[o + 1] += ripple * Math.sin(time * 1.6 + u * 11);
    const turn = wordTwist[Math.max(0, Math.min(POINTS - 1, Math.round(at)))];
    const sway = still ? 0 : (0.14 - 0.06 * settled) * Math.sin(time * 1.3 + u * 14);
    twist[i] = turn + sway;
  }
}

function pathAt(i: number, k: number) {
  if (i >= 0) return word[Math.min(i, POINTS - 1) * 3 + k];
  return approach[Math.min(-i - 1, POINTS - 1) * 3 + k];
}
