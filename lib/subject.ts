/**
 * Turns what the cut-out model saw into a clean cut-out. The model gives a small
 * mask, from 0 for background to 1 for the subject. This file only does the sums.
 */

export const MASK_SIDE = 768;
/** Below this the model is only guessing. Above the second number it's sure enough. */
const UNSURE = 0.08, SURE = 0.4;
/** With less of the picture than this, or nearly all of it, there was nothing to cut out. */
const TOO_LITTLE = 0.002, TOO_MUCH = 0.985;

/** The numbers the model expects: red, green and blue one after the other, from -0.5 to 0.5. */
export function modelInput(rgba: Uint8ClampedArray): Float32Array {
  const count = rgba.length / 4, input = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) for (let c = 0; c < 3; c++) input[c * count + i] = rgba[i * 4 + c] / 255 - 0.5;
  return input;
}

/** Makes up the model's mind where it hesitated, so the subject isn't see-through. */
export function decide(mask: Float32Array): Float32Array {
  return mask.map((value) => {
    const t = Math.max(0, Math.min(1, (value - UNSURE) / (SURE - UNSURE)));
    return t * t * (3 - 2 * t);
  });
}

export function hasSubject(mask: Float32Array): boolean {
  let solid = 0;
  for (const value of mask) if (value > 0.5) solid++;
  return solid > mask.length * TOO_LITTLE && solid < mask.length * TOO_MUCH;
}

/** Stretches a square mask over the whole photo, smoothly. */
export function stretch(mask: Float32Array, side: number, width: number, height: number): Float32Array {
  const out = new Float32Array(width * height);
  const at = (i: number, length: number) => Math.max(0, Math.min(side - 1, ((i + 0.5) * side) / length - 0.5));
  for (let y = 0; y < height; y++) {
    const sy = at(y, height), y0 = Math.floor(sy), y1 = Math.min(side - 1, y0 + 1), fy = sy - y0;
    for (let x = 0; x < width; x++) {
      const sx = at(x, width), x0 = Math.floor(sx), x1 = Math.min(side - 1, x0 + 1), fx = sx - x0;
      const top = mask[y0 * side + x0] * (1 - fx) + mask[y0 * side + x1] * fx, bottom = mask[y1 * side + x0] * (1 - fx) + mask[y1 * side + x1] * fx;
      out[y * width + x] = top * (1 - fy) + bottom * fy;
    }
  }
  return out;
}

/** The average around every pixel, within `reach`. Takes as long for a big reach as for a small one. */
export function blur(values: Float32Array, width: number, height: number, reach: number): Float32Array {
  const across = new Float32Array(values.length), out = new Float32Array(values.length);
  const pass = (from: Float32Array, to: Float32Array, lines: number, length: number, line: number, step: number) => {
    for (let l = 0; l < lines; l++) {
      const start = l * line;
      let sum = 0, count = 0;
      for (let i = 0; i <= Math.min(reach, length - 1); i++) { sum += from[start + i * step]; count++; }
      for (let i = 0; i < length; i++) {
        to[start + i * step] = sum / count;
        if (i + reach + 1 < length) { sum += from[start + (i + reach + 1) * step]; count++; }
        if (i - reach >= 0) { sum -= from[start + (i - reach) * step]; count--; }
      }
    }
  };
  pass(values, across, height, width, width, 1);
  pass(across, out, width, height, 1, width);
  return out;
}

/** Moves the mask's soft edge onto the real edge in the photo (a guided filter), and leaves the rest alone. */
export function snapToEdges(mask: Float32Array, rgba: Uint8ClampedArray, width: number, height: number, reach: number): Float32Array {
  const light = new Float32Array(mask.length), both = new Float32Array(mask.length), squared = new Float32Array(mask.length);
  for (let i = 0; i < mask.length; i++) {
    light[i] = (rgba[i * 4] * 0.299 + rgba[i * 4 + 1] * 0.587 + rgba[i * 4 + 2] * 0.114) / 255;
    both[i] = light[i] * mask[i];
    squared[i] = light[i] * light[i];
  }
  const meanLight = blur(light, width, height, reach), meanMask = blur(mask, width, height, reach);
  const slope = blur(both, width, height, reach), offset = blur(squared, width, height, reach);
  for (let i = 0; i < mask.length; i++) {
    const a = (slope[i] - meanLight[i] * meanMask[i]) / (offset[i] - meanLight[i] * meanLight[i] + 1e-3);
    slope[i] = a;
    offset[i] = meanMask[i] - a * meanLight[i];
  }
  const slopes = blur(slope, width, height, reach), offsets = blur(offset, width, height, reach);
  const out = new Float32Array(mask.length);
  for (let i = 0; i < mask.length; i++) {
    // Well inside or outside, the model already knew.
    if (meanMask[i] < 0.004 || meanMask[i] > 0.996) out[i] = mask[i];
    else out[i] = Math.max(0, Math.min(1, slopes[i] * light[i] + offsets[i]));
  }
  return out;
}

/**
 * Applies the mask to the photo. The rim is shaved a little, and its pixels take
 * their colour from the subject beside them, so no line of old background is left.
 */
export function cutOut(rgba: Uint8ClampedArray, mask: Float32Array, width: number, height: number, reach: number): Uint8ClampedArray {
  const out = new Uint8ClampedArray(rgba), solid = new Float32Array(mask.length), alpha = new Float32Array(mask.length);
  for (let i = 0; i < mask.length; i++) {
    alpha[i] = Math.max(0, Math.min(1, (mask[i] - 0.18) / 0.74));
    solid[i] = alpha[i] >= 1 ? 1 : 0;
  }
  const near = blur(solid, width, height, reach);
  for (let c = 0; c < 3; c++) {
    const colour = new Float32Array(mask.length);
    for (let i = 0; i < mask.length; i++) colour[i] = solid[i] * rgba[i * 4 + c];
    const around = blur(colour, width, height, reach);
    for (let i = 0; i < mask.length; i++) {
      if (alpha[i] <= 0 || alpha[i] >= 1 || near[i] < 0.02) continue;
      out[i * 4 + c] = (around[i] / near[i]) * (1 - alpha[i]) + rgba[i * 4 + c] * alpha[i];
    }
  }
  for (let i = 0; i < mask.length; i++) out[i * 4 + 3] = Math.round((rgba[i * 4 + 3] * alpha[i]));
  return out;
}
