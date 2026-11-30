// The ASCII pass. A frame is a grid of cells; each cell shows the photo, or type, or a blend.
// "paper" cells: ink glyphs on pale paper, dense where the picture is dark (the look Kristian liked on the A-roll).
// "tint" cells: the photo flattened to the cell's colour with a lighter glyph on top (the bright landscape look).
// Everything is a pure function of the frame number, so preview and render match.
/** Ported from the long-form edit (~/Programming/assistant-ui-edit/src/ascii/engine.ts) for 1080×1920 shorts. */
const BLUE: [number, number, number] = [10, 132, 255];

export const W = 1080;
export const H = 1920;
export const CELL_W = 14;
export const CELL_H = 19;
export const COLS = Math.ceil(W / CELL_W);
export const ROWS = Math.ceil(H / CELL_H);

export const PAPER: [number, number, number] = [244, 241, 236];
const RAMP = " .:-=+*x0X#@";
/** The "soft" look's ramp (19 Nov 2026 references: Settle, Bakers Studio): dots and dashes at the light edge of a mass,
 *  letters through the middle, heavy symbols in the darkest part. */
const SOFT_RAMP = " .-=+oakbdhW#M&$";
const SCRAMBLE = "01xX#@*+=%&$?/<>";
const DENSE = "@#0X8%&";

export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const smooth = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);

export function hash(x: number, y: number, s: number) {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function vnoise(x: number, y: number, s: number) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export const fbm = (x: number, y: number, s = 1) =>
  0.55 * vnoise(x, y, s) + 0.3 * vnoise(x * 2.1, y * 2.1, s + 7) + 0.15 * vnoise(x * 4.3, y * 4.3, s + 13);

// Average colour per cell: draw the source tiny, read it back.
let sampler: CanvasRenderingContext2D | null = null;
/** `rect`: the part of the source that fills the frame (his landscape footage cropped to the portrait frame). */
export type SrcRect = { x: number; y: number; w: number; h: number };
export function sample(src: CanvasImageSource, rect?: SrcRect): Uint8ClampedArray {
  if (!sampler) {
    const c = document.createElement("canvas");
    c.width = COLS;
    c.height = ROWS;
    sampler = c.getContext("2d", { willReadFrequently: true })!;
  }
  if (rect) sampler.drawImage(src, rect.x, rect.y, rect.w, rect.h, 0, 0, COLS, ROWS);
  else sampler.drawImage(src, 0, 0, COLS, ROWS);
  return sampler.getImageData(0, 0, COLS, ROWS).data.slice();
}

/**
 * paper: ink glyphs on pale paper. tint: the photo flattened per cell, a lighter glyph on top (the crisp landscape look).
 * soft (the house look since 19 Nov 2026): no cell fill, the defocused photo shows straight through; each glyph is the
 * colour of the pixel under it, a little lighter on dark ground and a little darker on light ground, so the type reads as
 * texture in the picture rather than a layer on it.
 */
/** tone (19 Nov 2026, the transition surface): his footage turned to type in its own colours: each cell filled with the
 *  pixel's colour, a lighter glyph on dark ground and a darker one on light ground. Replaces cream paper in the FULL
 *  sweep, which flashed white over his dark room ("it might feel like flashbang"). */
export type Layer = { px: Uint8ClampedArray; style: "paper" | "tint" | "soft" | "tone" };

export type Cell = { x: number; y: number; c: number; r: number };
export type FrameSpec = {
  base: CanvasImageSource | null; // the photo under everything; null = transparent (type over the live stage)
  baseFilter?: string; // CSS filter for the base (match the A-roll grade)
  a: Layer; // layer a cell shows before it flips
  b?: Layer; // layer it flips to
  mask: (p: Cell) => number; // 0 photo … 1 fully type
  flip?: (p: Cell) => number; // 0 = layer a, 1 = layer b; cells in between scramble
  heat?: (p: Cell) => number; // 0…1: scramble and accent colour on a leading edge
  calm?: (p: Cell) => number; // 0…1: fade glyphs out (keep the cell) so words can sit on clean paper
  flatten?: number; // how much a tint cell is flattened to its average colour (0.55 at rest, ~0.9 while flipping)
  softRange?: [number, number]; // soft layer: the picture's own [dark, light] luminance, so the ramp spans this picture
  softLift?: number; // soft layer: how far a glyph moves off its pixel's colour (1 = default; >1 reads stronger)
  override?: (p: Cell) => { rgb: [number, number, number]; amt: number; wash?: number } | null; // cells drawn as dense accent type (shapes made of the grid)
  frame: number;
};

export function drawFrame(ctx: CanvasRenderingContext2D, s: FrameSpec) {
  ctx.globalAlpha = 1;
  if (s.base) {
    ctx.filter = s.baseFilter ?? "none";
    ctx.drawImage(s.base, 0, 0, W, H);
    ctx.filter = "none";
  } else {
    ctx.clearRect(0, 0, W, H);
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `600 15px "SF Mono Lab", "SF Mono", Menlo, monospace`;
  const shimmer = Math.floor(s.frame / 3); // glyph churn every 3 frames, never per frame

  const ACCENT = BLUE;

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const x = c * CELL_W, y = r * CELL_H;
      const p = { x: x + CELL_W / 2, y: y + CELL_H / 2, c, r };
      const ov = s.override ? s.override(p) : null;
      const ovAmt = ov ? clamp(ov.amt) : 0;
      const m = Math.max(clamp(s.mask(p)), ovAmt);
      if (m <= 0.02) continue;

      const f = s.b && s.flip ? clamp(s.flip(p)) : 0;
      const layer = f >= 0.5 && s.b ? s.b : s.a;
      const i = (r * COLS + c) * 4;
      const R = layer.px[i], G = layer.px[i + 1], B = layer.px[i + 2];
      const lum = (0.2126 * R + 0.7152 * G + 0.0722 * B) / 255;
      const scramble = Math.max(1 - Math.abs(2 * f - 1), s.heat ? s.heat(p) : 0);

      // cell fill
      if (layer.style === "paper") {
        ctx.globalAlpha = m;
        ctx.fillStyle = `rgb(${PAPER[0]},${PAPER[1]},${PAPER[2]})`;
        ctx.fillRect(x, y, CELL_W, CELL_H);
      } else if (layer.style === "tint" || layer.style === "tone") {
        ctx.globalAlpha = m * (s.flatten ?? 0.55);
        ctx.fillStyle = `rgb(${R},${G},${B})`;
        ctx.fillRect(x, y, CELL_W, CELL_H);
      } else if ((s.flatten ?? 0) > 0) {
        // soft: no fill at rest; while it flips in from paper, a fading fill hides the hand-over
        ctx.globalAlpha = m * (s.flatten ?? 0);
        ctx.fillStyle = `rgb(${R},${G},${B})`;
        ctx.fillRect(x, y, CELL_W, CELL_H);
      }

      // glyph
      let g: string;
      if (scramble > 0.35 && hash(c, r, shimmer) < scramble) {
        g = SCRAMBLE[Math.floor(hash(c + 31, r, shimmer) * SCRAMBLE.length)];
      } else if (layer.style === "soft") {
        // dark → heavy, but relative to the picture: s.softRange stretches the picture's own light/dark span
        const [lo, hi] = s.softRange ?? [0.2, 0.9];
        const t = clamp((hi - lum) / Math.max(0.05, hi - lo));
        const k = clamp(t * (SOFT_RAMP.length - 1) + (hash(c, r, 3) - 0.5) * 1.6, 0, SOFT_RAMP.length - 1);
        g = SOFT_RAMP[Math.round(k)];
      } else if (layer.style === "tone") {
        // his room is mostly dark: lift the ramp so the darks still carry quiet type and the lights get the dense glyphs
        const k = clamp((0.22 + lum * 0.95) * (RAMP.length - 1) + (hash(c, r, 3) - 0.5) * 2.2, 0, RAMP.length - 1);
        g = RAMP[Math.round(k)];
      } else {
        const t = layer.style === "paper" ? 1 - lum : lum;
        const k = clamp(t * (RAMP.length - 1) + (hash(c, r, 3) - 0.5) * 2.2, 0, RAMP.length - 1);
        g = RAMP[Math.round(k)];
      }
      if (ovAmt > 0.02 && ov) {
        // a shape made of the grid: dense glyphs in the shape's colour, flickering until fully in
        const settled = ovAmt > 0.98;
        const dg = DENSE[Math.floor(hash(c, r, settled ? 11 : shimmer) * DENSE.length)];
        ctx.globalAlpha = ovAmt * (ov.wash ?? 0.12); // a faint wash of the shape's colour so it reads as one form
        ctx.fillStyle = `rgb(${ov.rgb[0]},${ov.rgb[1]},${ov.rgb[2]})`;
        ctx.fillRect(x, y, CELL_W, CELL_H);
        ctx.globalAlpha = ovAmt;
        ctx.fillText(dg, x + CELL_W / 2, y + CELL_H / 2 + 1);
        continue;
      }
      if (g === " ") continue;

      let gr: number, gg: number, gb: number;
      if (layer.style === "paper") {
        gr = R * 0.55 + 20; gg = G * 0.55 + 22; gb = B * 0.55 + 26;
      } else if (layer.style === "tone") {
        const up = lum < 0.55;
        gr = up ? R + (255 - R) * 0.5 : R * 0.5; gg = up ? G + (255 - G) * 0.5 : G * 0.5; gb = up ? B + (255 - B) * 0.5 : B * 0.5;
      } else if (layer.style === "soft") {
        // the pixel's own colour, nudged away from its luminance: lighter on dark ground, darker on light ground
        const up = lum < 0.62;
        const k = Math.min(0.9, (up ? 0.34 : 0.2) * (s.softLift ?? 1));
        gr = up ? R + (255 - R) * k : R * (1 - k); gg = up ? G + (255 - G) * k : G * (1 - k); gb = up ? B + (255 - B) * k : B * (1 - k);
      } else {
        gr = R + (255 - R) * 0.62; gg = G + (255 - G) * 0.62; gb = B + (255 - B) * 0.62;
      }
      const heat = s.heat ? clamp(s.heat(p)) : 0;
      if (heat > 0) {
        gr += (ACCENT[0] - gr) * heat; gg += (ACCENT[1] - gg) * heat; gb += (ACCENT[2] - gb) * heat;
      }
      // soft glyphs stay texture (≤ 80 %): you notice the picture first, the type second
      ctx.globalAlpha = clamp(Math.max(m * (layer.style === "soft" ? 0.8 : 1.15), heat * 0.95)) * (s.calm ? 1 - clamp(s.calm(p)) : 1);
      ctx.fillStyle = `rgb(${gr | 0},${gg | 0},${gb | 0})`;
      ctx.fillText(g, x + CELL_W / 2, y + CELL_H / 2 + 1);
    }
  }
  ctx.globalAlpha = 1;
}

// ---------- masks the variants share ----------

// A noisy vertical edge at `edge` px; left of it is type. `t` (seconds) makes the edge breathe.
export const sweepMask = (edge: number, t: number, soft = 150) => (p: Cell) => {
  const wob = (fbm(p.y / 140, t * 0.5, 9) - 0.5) * 360 + (fbm(p.x / 90, p.y / 90 + t * 0.3, 4) - 0.5) * 140;
  return smooth(edge + soft, edge - soft, p.x + wob);
};

// A noisy circle of radius `radius` around (cx, cy); inside is type.
export const bloomMask = (cx: number, cy: number, radius: number, t: number, soft = 110) => (p: Cell) => {
  const d = Math.hypot(p.x - cx, p.y - cy);
  const wob = (fbm(Math.atan2(p.y - cy, p.x - cx) * 2 + 10, t * 0.6, 21) - 0.5) * 260 + (fbm(p.x / 80, p.y / 80, 22) - 0.5) * 120;
  return smooth(radius + soft, radius - soft, d + wob);
};

// Cells flip from layer a to b in a noisy left-to-right order as `p` goes 0 → 1.
export const flipOrder = (progress: number) => (p: Cell) => {
  const order = fbm(p.x / 220, p.y / 220, 31) * 0.65 + (p.x / W) * 0.35;
  return smooth(order - 0.07, order + 0.07, progress * 1.2 - 0.1);
};

// The resting look of a bright landscape: type in drifting patches, densest high in the frame.
export const skyRest = (px: Uint8ClampedArray, seed: number) => (p: Cell) => {
  const i = (p.r * COLS + p.c) * 4;
  const l = (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255;
  const n = fbm(p.x / 260, p.y / 220, seed);
  const top = smooth(0.95, 0.15, p.y / H);
  const highlights = smooth(0.78, 0.92, l) * 0.55;
  // a sparse scatter of single glyphs low in the frame, like light catching the grass
  const scatter = hash(p.c, p.r, seed + 50) > 0.95 ? 0.7 * smooth(0.45, 0.8, p.y / H) : 0;
  return clamp((n * 1.35 - 0.35) * 1.6 * top + top * 0.25 - highlights + scatter);
};

/**
 * The resting look of a defocused picture (19 Nov 2026, the soft look): type gathers in the picture's darker masses,
 * in drifting fields, the way the references put dense letters over a dark hill or tree and leave the open sky clear
 * apart from a faint dot grid. Relative to the picture (lumRange), so a pale picture still gets its fields.
 */
export const shadeRest = (px: Uint8ClampedArray, seed: number, t = 0) => {
  const [lo, hi] = lumRange(px);
  return (p: Cell) => {
    const i = (p.r * COLS + p.c) * 4;
    const l = (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255;
    const dark = clamp((hi - l) / Math.max(0.05, hi - lo)); // 0 lightest … 1 darkest part of this picture
    const n = fbm(p.x / 300 + t * 0.03, p.y / 240, seed); // slow drift
    const field = smooth(0.3, 0.7, dark) * clamp(0.15 + (n - 0.38) * 2.4); // fields with holes, never one solid block
    // a faint dot grid in the light, open areas (every other cell, very low)
    const dots = (p.c + p.r) % 2 === 0 ? 0.16 * smooth(0.5, 0.15, dark) * smooth(0.3, 0.6, n) : 0;
    return clamp(field + dots);
  };
};

/** The 5th and 95th percentile luminance of a sampled picture: its own dark and light. */
const rangeCache = new WeakMap<Uint8ClampedArray, [number, number]>();
export const lumRange = (px: Uint8ClampedArray): [number, number] => {
  const hit = rangeCache.get(px);
  if (hit) return hit;
  const ls: number[] = [];
  for (let i = 0; i < px.length; i += 4) ls.push((0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255);
  ls.sort((a, b) => a - b);
  const r: [number, number] = [ls[Math.floor(ls.length * 0.05)] ?? 0, ls[Math.floor(ls.length * 0.95)] ?? 1];
  rangeCache.set(px, r);
  return r;
};

// From full type down to the resting look, cells dropping out in a noisy order as `q` goes 0 → 1.
export const settle = (rest: (p: Cell) => number, q: number) => (p: Cell) => {
  const order = fbm(p.x / 180, p.y / 180, 41);
  const held = 1 - smooth(order - 0.08, order + 0.08, q * 1.2 - 0.1);
  const r = rest(p);
  return r + (1 - r) * held;
};

// ---------- any-size ASCII image (for worlds bigger than the frame) ----------
export type ImageGrid = { cols: number; rows: number; px: Uint8ClampedArray };
export function sampleGrid(src: CanvasImageSource, cols: number, rows: number): ImageGrid {
  const c = document.createElement("canvas");
  c.width = cols;
  c.height = rows;
  const x = c.getContext("2d", { willReadFrequently: true })!;
  x.drawImage(src, 0, 0, cols, rows);
  return { cols, rows, px: x.getImageData(0, 0, cols, rows).data.slice() };
}

// The resting tint look on an image of any size. mask(u, v, lum) with u, v in 0..1.
export function drawAsciiImage(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource,
  g: ImageGrid,
  o: { w: number; h: number; frame: number; mask: (u: number, v: number, lum: number, c: number, r: number) => number; tint?: number; flatten?: number },
) {
  const cw = o.w / g.cols, ch = o.h / g.rows;
  ctx.globalAlpha = 1;
  ctx.drawImage(img, 0, 0, o.w, o.h);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `600 ${Math.round(ch * 0.79)}px "SF Mono Lab", "SF Mono", Menlo, monospace`;
  const churn = Math.floor(o.frame / 3);
  const tint = o.tint ?? 0.6, flatten = o.flatten ?? 0.5;
  for (let r = 0; r < g.rows; r++) {
    for (let c = 0; c < g.cols; c++) {
      const i = (r * g.cols + c) * 4, R = g.px[i], G = g.px[i + 1], B = g.px[i + 2];
      const lum = (0.2126 * R + 0.7152 * G + 0.0722 * B) / 255;
      const m = clamp(o.mask((c + 0.5) / g.cols, (r + 0.5) / g.rows, lum, c, r));
      if (m <= 0.02) continue;
      ctx.globalAlpha = m * flatten;
      ctx.fillStyle = `rgb(${R},${G},${B})`;
      ctx.fillRect(c * cw, r * ch, cw + 0.5, ch + 0.5);
      const flicker = hash(c, r, churn) < 0.08 ? (hash(c + 7, r, churn) - 0.5) * 4 : 0; // a few cells churn
      const k = clamp(lum * (RAMP.length - 1) + (hash(c, r, 3) - 0.5) * 2.2 + flicker, 0, RAMP.length - 1);
      const glyph = RAMP[Math.round(k)];
      if (glyph === " ") continue;
      ctx.globalAlpha = clamp(m * 1.15);
      ctx.fillStyle = `rgb(${(R + (255 - R) * tint) | 0},${(G + (255 - G) * tint) | 0},${(B + (255 - B) * tint) | 0})`;
      ctx.fillText(glyph, c * cw + cw / 2, r * ch + ch / 2 + 1);
    }
  }
  ctx.globalAlpha = 1;
}

// How much of each cell a piece of text covers (0..1), for shapes made of the grid.
export function textCoverage(text: string, font: string, cx: number, cy: number, halo = 0): Float32Array {
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const x = c.getContext("2d", { willReadFrequently: true })!;
  x.fillStyle = "#fff";
  x.font = font;
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillText(text, cx, cy);
  if (halo > 0) {
    x.strokeStyle = "#fff";
    x.lineWidth = halo;
    x.lineJoin = "round";
    x.strokeText(text, cx, cy);
  }
  const d = x.getImageData(0, 0, W, H).data;
  const out = new Float32Array(COLS * ROWS);
  for (let r = 0; r < ROWS; r++)
    for (let col = 0; col < COLS; col++) {
      let sum = 0;
      for (const [dx, dy] of [[0.25, 0.25], [0.75, 0.25], [0.5, 0.5], [0.25, 0.75], [0.75, 0.75]]) {
        const px = Math.min(W - 1, Math.floor((col + dx) * CELL_W)), py = Math.min(H - 1, Math.floor((r + dy) * CELL_H));
        sum += d[(py * W + px) * 4 + 3] / 255;
      }
      out[r * COLS + col] = sum / 5;
    }
  return out;
}
