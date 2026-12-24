import { POINTS, shapeAt, WORD } from "./shape.ts";

/**
 * Draws the ribbon as a curved strip of satin with WebGL 2: threads that catch
 * the light, soft folds, and shadows on itself and on the page behind it.
 */

const ACROSS = 9;
const HALF_WIDTH = 0.3;
const FLOATS = 11;
const SHADOW_SIZE = 1536;
/** How far behind the ribbon the page seems to be. */
const PAGE_DEPTH = -0.5;
const LIGHT = [-0.42, 0.62, 0.95];

const RIBBON_VERTEX = `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 along;
layout(location=3) in vec2 uv;
uniform vec2 scale;
uniform vec2 slant;
uniform bool shadowPass;
out vec3 vPosition; out vec3 vNormal; out vec3 vAlong; out vec2 vUv;
void main() {
  vPosition = position; vNormal = normal; vAlong = along; vUv = uv;
  if (shadowPass) {
    gl_Position = vec4((position.xy - slant * position.z) / vec2(8.0, 4.0), -position.z * 0.4, 1.0);
  } else {
    float near = 16.0 / (16.0 - position.z);
    gl_Position = vec4(position.xy * scale * near, -position.z * 0.4, 1.0);
  }
}`;

const SHADOW_LOOKUP = `
uniform highp sampler2D shadowMap;
uniform vec2 slant;
float noise(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float lit(vec3 p, float spread, float bias) {
  vec2 centre = (p.xy - slant * p.z) / vec2(8.0, 4.0) * 0.5 + 0.5;
  float depth = -p.z * 0.4 * 0.5 + 0.5 - bias;
  float turn = noise(gl_FragCoord.xy) * 6.2831;
  float sum = 0.0;
  for (int i = 0; i < 28; i++) {
    float r = sqrt((float(i) + 0.5) / 28.0) * spread;
    float a = float(i) * 2.39996 + turn;
    vec2 at = centre + vec2(cos(a), sin(a)) * r / vec2(16.0, 8.0);
    sum += texture(shadowMap, at).r < depth ? 0.0 : 1.0;
  }
  return sum / 28.0;
}`;

const RIBBON_FRAGMENT = `#version 300 es
precision highp float;
in vec3 vPosition; in vec3 vNormal; in vec3 vAlong; in vec2 vUv;
uniform vec3 light;
uniform float ribbonLength;
uniform bool shadowPass;
out vec4 colour;
${SHADOW_LOOKUP}
void main() {
  // Cut both ends into a swallowtail.
  float fromEnd = min(vUv.x, ribbonLength - vUv.x);
  if (fromEnd < 0.24 * (1.0 - abs(vUv.y))) discard;
  if (shadowPass) { colour = vec4(1.0); return; }

  vec3 n = normalize(vNormal);
  vec3 along = normalize(vAlong);
  vec3 across = normalize(cross(n, along));
  // Fine creases running along the fabric.
  float crease = 0.17 * sin(vUv.y * 4.0 + 2.4 * sin(vUv.x * 0.9)) + 0.05 * sin(vUv.y * 11.0 + vUv.x * 1.7);
  n = normalize(n + across * crease + along * 0.14 * sin(vUv.x * 2.6 + vUv.y * 1.6 + sin(vUv.x * 0.7)));
  if (n.z < 0.0) n = -n;

  vec3 view = vec3(0.0, 0.0, 1.0);
  vec3 halfway = normalize(light + view);
  float shade = lit(vPosition, 0.13, 0.02);
  float diffuse = max(dot(n, light), 0.0);

  // Satin reflects in bands, because its threads all run the same way.
  float t = dot(along, halfway);
  float threads = pow(sqrt(max(0.0, 1.0 - t * t)), 34.0);
  float facing = pow(max(dot(n, halfway), 0.0), 5.0);
  // Two soft windows reflected in the cloth, one above and one to the right.
  vec3 r = reflect(-view, n);
  float above = exp(-pow((dot(r.xy, vec2(-0.45, 0.89)) - 0.42) / 0.20, 2.0));
  float beside = exp(-pow((dot(r.xy, vec2(0.94, 0.34)) - 0.80) / 0.17, 2.0));
  float rim = pow(1.0 - abs(n.z), 3.0);

  vec3 deep = vec3(0.050, 0.020, 0.011);
  vec3 brown = vec3(0.175, 0.072, 0.040);
  vec3 sheen = vec3(0.800, 0.500, 0.340);
  vec3 c = mix(deep, brown, smoothstep(0.25, 1.0, diffuse));
  c *= 0.42 + 0.75 * diffuse * shade;
  c += sheen * (0.20 * facing * threads + 0.42 * above) * (0.25 + 0.75 * shade);
  c += sheen * 0.13 * beside;
  c += vec3(0.42, 0.25, 0.17) * rim * 0.10;
  // Darker towards the edges, like a hem turning away.
  c *= 1.0 - 0.28 * pow(abs(vUv.y), 6.0);
  colour = vec4(pow(c, vec3(1.0 / 2.2)), 1.0);
}`;

const PAGE_VERTEX = `#version 300 es
uniform vec2 scale;
out vec2 at;
void main() {
  vec2 corner = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  at = corner / scale;
  gl_Position = vec4(corner, 0.999, 1.0);
}`;

const PAGE_FRAGMENT = `#version 300 es
precision highp float;
in vec2 at;
out vec4 colour;
${SHADOW_LOOKUP}
void main() {
  float close = 1.0 - lit(vec3(at, ${PAGE_DEPTH.toFixed(2)}), 0.16, 0.0);
  float wide = 1.0 - lit(vec3(at - vec2(0.08, -0.12), ${PAGE_DEPTH.toFixed(2)}), 0.55, 0.0);
  float a = 0.20 * close + 0.22 * wide;
  colour = vec4(vec3(0.24, 0.13, 0.08) * a, a);
}`;

function program(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const p = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(p, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    throw new Error(`Ribbon shader failed: ${gl.getProgramInfoLog(p)} ${gl.getError()}`);
  }
  return { p, at: (name: string) => gl.getUniformLocation(p, name) };
}

/** How many pixels one ribbon unit takes up, leaving a margin: generous on wide screens, slim on narrow ones. */
export function unitFor(width: number, height: number) {
  const margin = width > height * 1.3 ? 1.26 : 1.09;
  return Math.min(width / (WORD.width * margin), height / (WORD.height * 1.25));
}

export type Ribbon = {
  /** Draws one moment, in seconds. `still` draws the finished word without movement. */
  draw(time: number, still?: boolean): void;
  dispose(): void;
};

/** Returns null if this browser can't draw the ribbon. */
export function createRibbon(canvas: HTMLCanvasElement): Ribbon | null {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true });
  if (!gl) return null;

  let ribbon: ReturnType<typeof program>, page: ReturnType<typeof program>;
  try {
    ribbon = program(gl, RIBBON_VERTEX, RIBBON_FRAGMENT);
    page = program(gl, PAGE_VERTEX, PAGE_FRAGMENT);
  } catch (error) {
    if (!gl.isContextLost()) console.warn(error);
    return null;
  }

  const vertices = new Float32Array(POINTS * ACROSS * FLOATS);
  const indices = new Uint16Array((POINTS - 1) * (ACROSS - 1) * 6);
  for (let i = 0, n = 0; i < POINTS - 1; i++) {
    for (let j = 0; j < ACROSS - 1; j++) {
      const a = i * ACROSS + j, b = a + ACROSS;
      indices.set([a, b, a + 1, a + 1, b, b + 1], n);
      n += 6;
    }
  }
  const mesh = gl.createVertexArray();
  const empty = gl.createVertexArray();
  gl.bindVertexArray(mesh);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, vertices.byteLength, gl.DYNAMIC_DRAW);
  [3, 3, 3, 2].reduce((offset, size, location) => {
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, FLOATS * 4, offset);
    return offset + size * 4;
  }, 0);
  const indexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

  const shadowMap = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, shadowMap);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SHADOW_SIZE, SHADOW_SIZE / 2, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  for (const [key, value] of [
    [gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ]) gl.texParameteri(gl.TEXTURE_2D, key, value);
  const shadowTarget = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadowTarget);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowMap, 0);

  const size = Math.hypot(...LIGHT);
  const slant = [LIGHT[0] / LIGHT[2], LIGHT[1] / LIGHT[2]];
  const position = new Float32Array(POINTS * 3);
  const twist = new Float32Array(POINTS);
  const bends = new Float32Array(POINTS);
  const widths = new Float32Array(POINTS);
  let ribbonLength = 1;

  /** Turns the line of points into a strip, narrowing where it turns tightly as real ribbon does. */
  function build(time: number, still: boolean) {
    shapeAt(time, position, twist, still);
    let distance = 0;
    for (let i = 1; i < POINTS - 1; i++) {
      const o = i * 3;
      const ax = position[o] - position[o - 3], ay = position[o + 1] - position[o - 2];
      const bx = position[o + 3] - position[o], by = position[o + 4] - position[o + 1];
      bends[i] = Math.abs(Math.atan2(ax * by - ay * bx, ax * bx + ay * by)) / (Math.hypot(bx, by) || 1);
    }
    // Ribbon gathers where it turns tightly. Averaging keeps the change gradual.
    const reach = 16;
    let sum = 0;
    for (let i = -reach; i < POINTS; i++) {
      sum += (bends[i + reach] ?? 0) - (bends[i - reach - 1] ?? 0);
      if (i >= 0) widths[i] = HALF_WIDTH / (1 + Math.pow((HALF_WIDTH * Math.min(sum / (2 * reach + 1), 12)) * 0.62, 2));
    }
    for (let i = 0; i < POINTS; i++) {
      const a = Math.max(0, i - 1) * 3, b = Math.min(POINTS - 1, i + 1) * 3, o = i * 3;
      let tx = position[b] - position[a], ty = position[b + 1] - position[a + 1], tz = position[b + 2] - position[a + 2];
      const length = Math.hypot(tx, ty, tz) || 1;
      tx /= length; ty /= length; tz /= length;
      const step = i ? Math.hypot(position[o] - position[o - 3], position[o + 1] - position[o - 2], position[o + 2] - position[o - 1]) : 0;
      distance += step;

      // Two directions square to the ribbon: flat on the page, and out of it.
      const flat = Math.hypot(tx, ty) || 1;
      const sx = -ty / flat, sy = tx / flat;
      const ux = -tz * sy, uy = tz * sx, uz = tx * sy - ty * sx;
      const cos = Math.cos(twist[i]), sin = Math.sin(twist[i]);
      const wx = cos * sx + sin * ux, wy = cos * sy + sin * uy, wz = sin * uz;
      const nx = cos * ux - sin * sx, ny = cos * uy - sin * sy, nz = cos * uz;

      for (let j = 0; j < ACROSS; j++) {
        const v = (j / (ACROSS - 1)) * 2 - 1;
        const lift = 0.025 * (1 - v * v), lean = 0.16 * v;
        const k = (i * ACROSS + j) * FLOATS;
        vertices[k] = position[o] + wx * v * widths[i] + nx * lift;
        vertices[k + 1] = position[o + 1] + wy * v * widths[i] + ny * lift;
        vertices[k + 2] = position[o + 2] + wz * v * widths[i] + nz * lift;
        vertices[k + 3] = nx + wx * lean;
        vertices[k + 4] = ny + wy * lean;
        vertices[k + 5] = nz + wz * lean;
        vertices[k + 6] = tx;
        vertices[k + 7] = ty;
        vertices[k + 8] = tz;
        vertices[k + 9] = distance;
        vertices[k + 10] = v;
      }
    }
    ribbonLength = distance;
  }

  return {
    draw(time, still = false) {
      if (gl.isContextLost()) return;
      const { width, height } = canvas;
      build(time, still);
      const unit = unitFor(width, height);
      const scale = [(2 * unit) / width, (2 * unit) / height];

      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, vertices);
      gl.enable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.useProgram(ribbon.p);
      gl.uniform2fv(ribbon.at("scale"), scale);
      gl.uniform2fv(ribbon.at("slant"), slant);
      gl.uniform3f(ribbon.at("light"), LIGHT[0] / size, LIGHT[1] / size, LIGHT[2] / size);
      gl.uniform1f(ribbon.at("ribbonLength"), ribbonLength);

      gl.bindVertexArray(mesh);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, shadowTarget);
      gl.viewport(0, 0, SHADOW_SIZE, SHADOW_SIZE / 2);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.uniform1i(ribbon.at("shadowPass"), 1);
      gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, width, height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.bindTexture(gl.TEXTURE_2D, shadowMap);
      gl.uniform1i(ribbon.at("shadowPass"), 0);
      gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);

      gl.useProgram(page.p);
      gl.uniform2fv(page.at("scale"), scale);
      gl.uniform2fv(page.at("slant"), slant);
      gl.bindVertexArray(empty);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteProgram(ribbon.p);
      gl.deleteProgram(page.p);
      gl.deleteBuffer(buffer);
      gl.deleteBuffer(indexBuffer);
      gl.deleteTexture(shadowMap);
      gl.deleteFramebuffer(shadowTarget);
      gl.deleteVertexArray(mesh);
      gl.deleteVertexArray(empty);
    },
  };
}
