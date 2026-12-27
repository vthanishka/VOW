/** Paper confetti with some weight to it: pieces shoot up, slow down in the air, then tumble and sway to the floor. All drawn on one canvas. */

type Shape = "paper" | "heart" | "star" | "dot" | "ribbon";
type Piece = {
  x: number; y: number; vx: number; vy: number; size: number; shape: Shape; front: string; back: string;
  /** Turning on the page, tumbling towards you, and swaying from side to side. */
  turn: number; spin: number; tumble: number; roll: number; sway: number; swing: number; wait: number;
};

/** Each colour with the shade its back shows as it tumbles. */
const PAPER = [["#a11638", "#6b0c23"], ["#b4cdf6", "#7f9fd8"], ["#ffa9cb", "#e07aa3"], ["#ffdf6b", "#e0b93a"], ["#fffaf3", "#e6d9c8"], ["#ff6f91", "#c94468"]];
const SHAPES: Shape[] = ["paper", "paper", "paper", "ribbon", "heart", "star", "dot"];
const GRAVITY = 1150, MOST = 420;
const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];
const between = (a: number, b: number) => a + Math.random() * (b - a);

let pieces: Piece[] = [], canvas: HTMLCanvasElement | null = null, frame = 0, last = 0;
let heart: Path2D, star: Path2D;

function shapes() {
  heart ??= new Path2D("M0 .46C-.36 .18-.5 .02-.5-.17-.5-.33-.38-.44-.24-.44-.13-.44-.05-.38 0-.28 .05-.38 .13-.44 .24-.44 .38-.44 .5-.33 .5-.17 .5 .02 .36 .18 0 .46Z");
  if (star) return;
  star = new Path2D();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.23 : 0.54, a = (i * Math.PI) / 5 - Math.PI / 2;
    star.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  star.closePath();
}

function sheet(): HTMLCanvasElement {
  if (canvas?.isConnected) return canvas;
  canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:none;pointer-events:none;z-index:99";
  document.body.append(canvas);
  const sharp = Math.min(devicePixelRatio || 1, 2);
  canvas.width = innerWidth * sharp;
  canvas.height = innerHeight * sharp;
  canvas.getContext("2d")?.scale(sharp, sharp);
  return canvas;
}

function add(x: number, y: number, count: number, angle: number, spread: number, power: [number, number], wait = 0) {
  for (let i = 0; i < count && pieces.length < MOST; i++) {
    const a = angle + (Math.random() + Math.random() - 1) * spread, speed = between(...power), [front, back] = pick(PAPER), shape = pick(SHAPES);
    pieces.push({
      x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, shape, front, back, size: between(9, 16) * (shape === "dot" ? 0.7 : shape === "heart" || shape === "star" ? 1.25 : 1),
      turn: between(0, 7), spin: between(-5, 5), tumble: between(0, 7), roll: between(4, 11), sway: between(0, 7), swing: between(25, 95), wait: wait + Math.random() * 0.07,
    });
  }
}

function draw(c: CanvasRenderingContext2D, p: Piece) {
  const facing = Math.cos(p.tumble);
  c.save();
  c.translate(p.x, p.y);
  c.rotate(p.turn);
  c.fillStyle = c.strokeStyle = facing > 0 ? p.front : p.back;
  if (p.shape === "ribbon") {
    c.lineWidth = p.size * 0.32;
    c.lineCap = "round";
    c.beginPath();
    for (let i = 0; i <= 10; i++) c.lineTo((i / 10 - 0.5) * p.size * 2.6, Math.sin(i * 0.95 + p.tumble) * p.size * 0.34);
    c.stroke();
  } else {
    // A piece seen edge-on is thin, but never quite gone.
    c.scale(p.size, p.size * (Math.sign(facing) || 1) * Math.max(0.1, Math.abs(facing)));
    if (p.shape === "paper") c.fillRect(-0.5, -0.32, 1, 0.64);
    else if (p.shape === "dot") { c.beginPath(); c.arc(0, 0, 0.5, 0, 7); c.fill(); }
    else c.fill(p.shape === "heart" ? heart : star);
  }
  c.restore();
}

function step(now: number) {
  const c = canvas?.getContext("2d");
  // After a pause, such as a hidden tab, carry on from where it was instead of jumping.
  const dt = Math.min(0.034, (now - last) / 1000);
  last = now;
  if (!canvas || !c) return void stop();
  c.clearRect(0, 0, innerWidth, innerHeight);
  const slow = Math.exp(-1.9 * dt);
  pieces = pieces.filter((p) => {
    if ((p.wait -= dt) > 0) return true;
    p.vx *= slow;
    p.vy = p.vy * slow + GRAVITY * dt * (p.shape === "ribbon" ? 0.42 : 0.55);
    p.sway += dt * 3.2;
    // It only sways once it's falling.
    p.x += (p.vx + Math.sin(p.sway) * p.swing * Math.min(1, Math.max(0, p.vy / 160))) * dt;
    p.y += p.vy * dt;
    p.turn += p.spin * dt;
    p.tumble += p.roll * dt;
    draw(c, p);
    return p.y < innerHeight + 40;
  });
  if (pieces.length) frame = requestAnimationFrame(step);
  else stop();
}
function stop() {
  cancelAnimationFrame(frame);
  frame = 0;
  pieces = [];
  canvas?.remove();
  canvas = null;
}

/** From a spot, a burst that opens like a fan. With no spot, two poppers from the bottom corners, for the big moments. */
export function throwConfetti(x?: number, y?: number, count = 90) {
  shapes();
  const reach = Math.sqrt(innerHeight) * 62;
  if (x === undefined || y === undefined) {
    const each = innerWidth < 600 ? 60 : 105;
    add(-10, innerHeight * 0.92, each, -1.08, 0.42, [reach * 0.6, reach * 1.25]);
    add(innerWidth + 10, innerHeight * 0.92, each, Math.PI + 1.08, 0.42, [reach * 0.6, reach * 1.25]);
    add(innerWidth / 2, innerHeight * 0.42, Math.round(each * 0.7), -Math.PI / 2, 2.2, [240, 900], 0.22);
  } else add(x, y, count, -Math.PI / 2, 1.15, [reach * 0.28, reach * 0.8]);
  const on = sheet();
  // The top layer, so it falls in front of an open window too. Older browsers put it over the page.
  try {
    if (on.showPopover) {
      if (on.matches(":popover-open")) on.hidePopover();
      on.popover = "manual";
      on.showPopover();
    }
  } catch { /* It still shows, just behind an open window. */ }
  if (!frame) { last = performance.now(); frame = requestAnimationFrame(step); }
}
