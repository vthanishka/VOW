/**
 * Finds the background of a photo by spreading out from its edges (and from anywhere someone taps),
 * over colours that stay close to where it started. It suits plain backgrounds. It can't tell a
 * person from a busy street, so people can tap to take more away.
 */
export type Pixels = { data: Uint8ClampedArray; width: number; height: number };
export type Tap = { x: number; y: number };

/** 1 for every pixel to remove. `reach` goes from 0, only the same colour, to 100. */
export function findBackground({ data, width, height }: Pixels, reach: number, taps: Tap[], fromEdges = true): Uint8Array {
  const gone = new Uint8Array(width * height), queue = new Int32Array(width * height);
  // The colour each spot is compared with. It drifts slowly, so soft shadows and gradients count as one background.
  const from = new Float32Array(width * height * 3);
  const limit = (6 + reach * 1.5) ** 2;
  let tail = 0;
  const start = (i: number) => {
    if (gone[i]) return;
    gone[i] = 1;
    for (let c = 0; c < 3; c++) from[i * 3 + c] = data[i * 4 + c];
    queue[tail++] = i;
  };
  if (fromEdges) {
    for (let x = 0; x < width; x++) { start(x); start((height - 1) * width + x); }
    for (let y = 0; y < height; y++) { start(y * width); start(y * width + width - 1); }
  }
  for (const tap of taps) {
    const x = Math.round(tap.x * (width - 1)), y = Math.round(tap.y * (height - 1));
    if (x >= 0 && y >= 0 && x < width && y < height) start(y * width + x);
  }
  const spread = (i: number, next: number) => {
    if (gone[next]) return;
    const [r, g, b] = [from[i * 3], from[i * 3 + 1], from[i * 3 + 2]];
    const [dr, dg, db] = [data[next * 4] - r, data[next * 4 + 1] - g, data[next * 4 + 2] - b];
    if (data[next * 4 + 3] > 20 && dr * dr + dg * dg + db * db > limit) return;
    gone[next] = 1;
    from[next * 3] = r + dr * 0.06; from[next * 3 + 1] = g + dg * 0.06; from[next * 3 + 2] = b + db * 0.06;
    queue[tail++] = next;
  };
  for (let head = 0; head < tail; head++) {
    const i = queue[head], x = i % width;
    if (x > 0) spread(i, i - 1);
    if (x < width - 1) spread(i, i + 1);
    if (i >= width) spread(i, i - width);
    if (i < width * (height - 1)) spread(i, i + width);
  }
  return gone;
}

/** Drops the crumbs: pieces far smaller than the biggest one. */
export function dropCrumbs(gone: Uint8Array, width: number, height: number, least = 0.03): Uint8Array {
  const seen = new Uint8Array(gone), stack: number[] = [], pieces: number[][] = [];
  for (let i = 0; i < gone.length; i++) {
    if (seen[i]) continue;
    const piece: number[] = [];
    seen[i] = 1;
    stack.push(i);
    while (stack.length) {
      const at = stack.pop()!, x = at % width;
      piece.push(at);
      for (const next of [x > 0 ? at - 1 : -1, x < width - 1 ? at + 1 : -1, at - width, at + width]) {
        if (next >= 0 && next < gone.length && !seen[next]) { seen[next] = 1; stack.push(next); }
      }
    }
    pieces.push(piece);
  }
  const biggest = pieces.reduce((most, p) => Math.max(most, p.length), 0), kept = new Uint8Array(gone);
  for (const piece of pieces) if (piece.length < biggest * least) for (const i of piece) kept[i] = 1;
  return kept;
}

/** How solid each pixel is, 0 to 255, with a soft edge one pixel wide. */
/** `outside` says what lies past the edges of the photo: normally background, but not when only a tapped part is gone. */
export function solidness(gone: Uint8Array, width: number, height: number, outside = false): Uint8ClampedArray {
  const alpha = new Uint8ClampedArray(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let kept = 0, near = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx, ny = y + dy;
          near++;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height ? outside : !gone[ny * width + nx]) kept++;
        }
      }
      const share = kept / near;
      // Shaves the rim, where the background's colour bleeds in.
      alpha[y * width + x] = share <= 0.5 ? 0 : Math.min(255, (share - 0.5) * 2 * 255);
    }
  }
  return alpha;
}

/** The smallest box around what's left, or null if nothing is. */
export function boxOf(alpha: Uint8ClampedArray, width: number, height: number) {
  let left = width, top = height, right = -1, bottom = -1;
  for (let i = 0; i < alpha.length; i++) {
    if (alpha[i] < 40) continue;
    const x = i % width, y = (i - x) / width;
    if (x < left) left = x;
    if (x > right) right = x;
    if (y < top) top = y;
    if (y > bottom) bottom = y;
  }
  return right < 0 ? null : { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
}
