/**
 * Draws a sheer organza bow. Each piece is a real curved surface with gathers and a corded edge,
 * lit and shaded per pixel. The pieces are separate so the bow can be tied and untied.
 */
import { blur, clamp, createSurface, hexToRgb, mix, smoothstep, type Surface } from "./canvas";

export type RibbonPiece = "loopLeft" | "loopRight" | "tailLeft" | "tailRight" | "knot" | "band";

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Where each piece sits on the 600 x 400 envelope. The knot is centred on 300, 235. */
export const RIBBON_BOXES: Record<RibbonPiece, Box> = {
  loopLeft: { x: 104, y: 118, width: 206, height: 176 },
  loopRight: { x: 290, y: 118, width: 206, height: 176 },
  tailLeft: { x: 150, y: 224, width: 170, height: 172 },
  tailRight: { x: 280, y: 224, width: 180, height: 172 },
  knot: { x: 262, y: 194, width: 76, height: 84 },
  band: { x: -4, y: 196, width: 608, height: 80 },
};

const KNOT = { x: 300, y: 235 } as const;
const { sin, cos, PI, abs, exp, max, min, sqrt, hypot } = Math;

type Point = readonly [number, number, number];

interface Strip {
  /** Position in envelope units. Positive z is towards the viewer. */
  at: (s: number, v: number) => Point;
  from: number;
  to: number;
  stepsS: number;
  stepsV: number;
  /** Length in units, so the cord twist has the same pitch on every piece. */
  length: number;
  /** Half width in units, so the cord has the same thickness everywhere. */
  halfWidth: (s: number) => number;
  dim: number;
  sheer: number;
  keep?: (s: number, v: number) => boolean;
}

interface Colors {
  ribbon: string;
  cord: string;
  sheen: string;
}

const LIGHT: Point = (() => {
  const l: Point = [-0.38, -0.58, 0.72];
  const n = hypot(...l);
  return [l[0] / n, l[1] / n, l[2] / n];
})();

function gather(near: number, v: number, seed: number, amount: number): number {
  return near * amount * (sin(v * 8.5 + seed) + 0.55 * sin(v * 15 + seed * 2.3) + 0.3 * sin(v * 25 + seed));
}

function loop(side: 1 | -1): { back: Strip; front: Strip } {
  const length = 158;
  const depth = 40;
  const tilt = side === 1 ? 0.5 : 0.56;
  const turn = side === 1 ? -0.2 : -0.27;
  const seed = side === 1 ? 0.4 : 2.1;
  const halfWidth = (s: number): number => mix(8, side === 1 ? 37 : 39, smoothstep(0.02, 0.8, sin(PI * s)));
  const at = (s: number, v: number): Point => {
    const out = sin(PI * s) ** 0.8;
    const x = length * out;
    const near = (1 - out) ** 1.3;
    const billow = 3.4 * sin(v * 2.6 + s * 9 + seed) * out;
    const z = depth * sin(2 * PI * s) * (0.55 + 0.45 * out) + gather(0.18 + near, v, seed + (s > 0.5 ? 1.7 : 0), 3.4) + billow;
    const flatY = v * halfWidth(s);
    const y = flatY * cos(tilt) + z * sin(tilt) + 9 * out * out;
    const depthZ = z * cos(tilt) - flatY * sin(tilt);
    return [KNOT.x + side * (x * cos(turn) - y * sin(turn)), KNOT.y - 2 + x * sin(turn) + y * cos(turn), depthZ];
  };
  const base = { at, stepsS: 110, stepsV: 72, length: length * 2.2, halfWidth, sheer: 0.7 };
  return {
    back: { ...base, from: 0.5, to: 0.985, dim: 0.86 },
    front: { ...base, from: 0.015, to: 0.5, dim: 1 },
  };
}

function tail(side: 1 | -1): Strip {
  const end: Point = side === 1 ? [118, 122, 0] : [-104, 132, 0];
  const bend: Point = side === 1 ? [30, 74, 0] : [-20, 70, 0];
  const seed = side === 1 ? 1.2 : 3.4;
  const halfWidth = (s: number): number => mix(8, 25, smoothstep(0, 0.65, s));
  const centre = (s: number): readonly [number, number] => [
    2 * s * (1 - s) * bend[0] + s * s * end[0],
    2 * s * (1 - s) * bend[1] + s * s * end[1],
  ];
  return {
    at: (s, v) => {
      const [x, y] = centre(s);
      const [x2, y2] = centre(s + 0.01);
      const l = hypot(x2 - x, y2 - y);
      const nx = -(y2 - y) / l;
      const ny = (x2 - x) / l;
      const ripple = sin(s * 7.4 + seed);
      const w = halfWidth(s) * v * (0.9 + 0.1 * ripple);
      const z = 11 * s * ripple + 5 * s * sin(v * 2.2 + s * 6 + seed) + gather((1 - s) ** 2.4, v, seed, 3);
      return [KNOT.x + x + nx * w, KNOT.y + 6 + y + ny * w + z * 0.22, z];
    },
    from: 0,
    to: 1,
    stepsS: 120,
    stepsV: 64,
    length: 170,
    halfWidth,
    dim: 0.97,
    sheer: 0.76,
    keep: (s, v) => s < 1 - 0.13 * (1 - abs(v)),
  };
}

const knot: Strip = {
  at: (s, v) => {
    const a = (s - 0.5) * PI;
    const pinch = 18.5 + 2.6 * (1 - cos(a)) + 0.8 * sin(s * 5);
    const fold = sin(v * 7 + 0.8) * 1.5 + sin(v * 13 + s * 1.4) * 0.8;
    return [KNOT.x + v * pinch + 1.4 * sin(a), KNOT.y + 26 * sin(a), 17 * cos(a) + fold + 6 * sqrt(max(0, 1 - v * v))];
  },
  from: 0,
  to: 1,
  stepsS: 64,
  stepsV: 64,
  length: 62,
  halfWidth: () => 20,
  dim: 1,
  sheer: 0.97,
};

const band: Strip = {
  at: (s, v) => {
    const x = s * 604 - 2;
    const near = exp(-((max(0, abs(x - KNOT.x) - 12) / 58) ** 2));
    const half = 23 - 9 * near;
    return [x, KNOT.y + v * half + 0.8 * sin(x * 0.021), gather(near * 0.8 + 0.05, v, 0.7, 2.6) + 1.6 * sin(v * 2.1 + x * 0.013)];
  },
  from: 0,
  to: 1,
  stepsS: 300,
  stepsV: 48,
  length: 604,
  halfWidth: () => 21,
  dim: 0.98,
  sheer: 0.72,
};

/** Draws one strip into a straight-alpha RGBA float buffer, nearest surface wins. */
function rasterise(strip: Strip, box: Box, scale: number, colors: Colors): Float32Array {
  const w = Math.round(box.width * scale);
  const h = Math.round(box.height * scale);
  const out = new Float32Array(w * h * 4);
  const depth = new Float32Array(w * h).fill(-1e9);
  const ribbon = hexToRgb(colors.ribbon);
  const cord = hexToRgb(colors.cord);
  const sheen = hexToRgb(colors.sheen);
  const columns = strip.stepsV + 1;
  const rows = strip.stepsS + 1;
  // Per vertex: x, y, z, normal x, normal y, normal z, s, v
  const FIELDS = 8;
  const vertices = new Float32Array(rows * columns * FIELDS);
  const span = strip.to - strip.from;
  for (let i = 0; i < rows; i++) {
    const s = strip.from + (span * i) / strip.stepsS;
    for (let j = 0; j < columns; j++) {
      const v = (j / strip.stepsV) * 2 - 1;
      const p = strip.at(s, v);
      const ds = span * 0.004;
      const a = strip.at(min(s + ds, strip.to), v);
      const a0 = strip.at(max(s - ds, strip.from), v);
      const b = strip.at(s, v + 0.01);
      const b0 = strip.at(s, v - 0.01);
      const [ux, uy, uz] = [a[0] - a0[0], a[1] - a0[1], a[2] - a0[2]];
      const [vx, vy, vz] = [b[0] - b0[0], b[1] - b0[1], b[2] - b0[2]];
      let nx = uy * vz - uz * vy;
      let ny = uz * vx - ux * vz;
      let nz = ux * vy - uy * vx;
      const n = (hypot(nx, ny, nz) || 1) * (nz < 0 ? -1 : 1);
      nx /= n;
      ny /= n;
      nz /= n;
      vertices.set([(p[0] - box.x) * scale, (p[1] - box.y) * scale, p[2], nx, ny, nz, s, v], (i * columns + j) * FIELDS);
    }
  }

  const shade = (index: number, nx: number, ny: number, nz: number, s: number, v: number): void => {
    if (strip.keep && !strip.keep(s, v)) return;
    const n = hypot(nx, ny, nz) || 1;
    const facing = abs(nz) / n;
    const lit = (nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) / n;
    const diffuse = clamp(lit * 0.62 + 0.42);
    const gloss = clamp((nx * -0.2 + ny * -0.32 + nz * 0.93) / n) ** 26;
    const fromEdge = (1 - abs(v)) * strip.halfWidth(s);
    const cordWidth = 2.1;
    const weave = 1 + 0.028 * sin(s * strip.length * 4.6) + 0.02 * sin(v * 95);
    let r: number;
    let g: number;
    let b: number;
    let alpha: number;
    if (fromEdge < cordWidth) {
      // Twisted cord: rounded across, with diagonal strands along its length.
      const across = (fromEdge / cordWidth) * 2 - 1;
      const strand = 0.5 + 0.5 * sin(s * strip.length * 1.55 + across * 1.5);
      const round = sqrt(max(0, 1 - across * across));
      const light = (0.62 + 0.42 * round) * (0.76 + 0.4 * strand) * (0.72 + 0.4 * diffuse);
      const lift = strand * round * 0.3;
      r = mix(cord[0] * light, sheen[0], lift);
      g = mix(cord[1] * light, sheen[1], lift);
      b = mix(cord[2] * light, sheen[2], lift);
      alpha = 1;
    } else {
      const light = mix(0.72, 1.16, diffuse) * weave * strip.dim;
      const shine = gloss * 0.42 + clamp(diffuse - 0.72) * 0.7;
      r = mix(ribbon[0] * light, sheen[0], shine);
      g = mix(ribbon[1] * light, sheen[1], shine);
      b = mix(ribbon[2] * light, sheen[2], shine);
      // Sheer cloth looks thicker where it turns away from you. That is what makes it read as organza.
      alpha = clamp(mix(strip.sheer, 1, (1 - facing) ** 0.8) * (0.97 + (weave - 1)));
      const seam = smoothstep(cordWidth, cordWidth + 1.6, fromEdge);
      r *= mix(0.82, 1, seam);
      g *= mix(0.82, 1, seam);
      b *= mix(0.82, 1, seam);
    }
    out[index * 4] = clamp(r, 0, 255);
    out[index * 4 + 1] = clamp(g, 0, 255);
    out[index * 4 + 2] = clamp(b, 0, 255);
    out[index * 4 + 3] = alpha;
  };

  const get = (vertex: number, field: number): number => vertices[vertex * FIELDS + field] ?? 0;
  const triangle = (a: number, b: number, c: number): void => {
    const [ax, ay, bx, by, cx, cy] = [get(a, 0), get(a, 1), get(b, 0), get(b, 1), get(c, 0), get(c, 1)];
    const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (abs(area) < 1e-6) return;
    const x0 = max(0, Math.floor(min(ax, bx, cx)));
    const x1 = min(w - 1, Math.ceil(max(ax, bx, cx)));
    const y0 = max(0, Math.floor(min(ay, by, cy)));
    const y1 = min(h - 1, Math.ceil(max(ay, by, cy)));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const wb = ((x - ax) * (cy - ay) - (y - ay) * (cx - ax)) / area;
        const wc = ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / area;
        const wa = 1 - wb - wc;
        if (wa < -1e-4 || wb < -1e-4 || wc < -1e-4) continue;
        const at = (field: number): number => wa * get(a, field) + wb * get(b, field) + wc * get(c, field);
        const index = y * w + x;
        const z = at(2);
        if (z <= (depth[index] ?? 0)) continue;
        depth[index] = z;
        shade(index, at(3), at(4), at(5), at(6), at(7));
      }
    }
  };
  for (let i = 0; i < strip.stepsS; i++) {
    for (let j = 0; j < strip.stepsV; j++) {
      const a = i * columns + j;
      triangle(a, a + 1, a + columns);
      triangle(a + 1, a + columns + 1, a + columns);
    }
  }
  return out;
}

/** Source-over, in place. */
function over(below: Float32Array, above: Float32Array): void {
  for (let i = 0; i < below.length; i += 4) {
    const a = above[i + 3] ?? 0;
    if (a === 0) continue;
    const under = (below[i + 3] ?? 0) * (1 - a);
    const alpha = a + under;
    for (let k = 0; k < 3; k++) below[i + k] = ((above[i + k] ?? 0) * a + (below[i + k] ?? 0) * under) / alpha;
    below[i + 3] = alpha;
  }
}

const SHADOW: Record<RibbonPiece, { strength: number; radius: number; drop: number }> = {
  loopLeft: { strength: 0.34, radius: 4, drop: 6 },
  loopRight: { strength: 0.34, radius: 4, drop: 6 },
  tailLeft: { strength: 0.26, radius: 3, drop: 4 },
  tailRight: { strength: 0.26, radius: 3, drop: 4 },
  knot: { strength: 0.42, radius: 3, drop: 3 },
  band: { strength: 0.2, radius: 2, drop: 2 },
};

export function drawRibbon(piece: RibbonPiece, colors: Colors, scale: number): Surface {
  const box = RIBBON_BOXES[piece];
  // Rendered at twice the size, then reduced, which smooths the edges.
  const fine = scale * 2;
  const w = Math.round(box.width * fine);
  const h = Math.round(box.height * fine);
  const strips: Strip[] = (() => {
    switch (piece) {
      case "loopLeft":
      case "loopRight": {
        const { back, front } = loop(piece === "loopRight" ? 1 : -1);
        return [back, front];
      }
      case "tailLeft":
        return [tail(-1)];
      case "tailRight":
        return [tail(1)];
      case "knot":
        return [knot];
      case "band":
        return [band];
    }
  })();

  const picture = new Float32Array(w * h * 4);
  for (const strip of strips) over(picture, rasterise(strip, box, fine, colors));

  const { strength, radius, drop } = SHADOW[piece];
  const mask = new Float32Array(w * h);
  const shift = Math.round(drop * fine);
  for (let y = shift; y < h; y++) {
    for (let x = 0; x < w; x++) mask[y * w + x] = picture[((y - shift) * w + x) * 4 + 3] ?? 0;
  }
  const soft = blur(mask, w, h, Math.round(radius * fine), 2);
  const shaded = new Float32Array(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    shaded[i * 4] = 30;
    shaded[i * 4 + 1] = 8;
    shaded[i * 4 + 2] = 14;
    // Fade out at the picture's edge so the soft shadow never ends in a straight line.
    const x = i % w;
    const y = (i - x) / w;
    const margin = piece === "band" ? 1 : clamp(min(x, w - 1 - x, y, h - 1 - y) / (3 * fine));
    shaded[i * 4 + 3] = (soft[i] ?? 0) * strength * margin;
  }
  over(shaded, picture);

  const { surface: large, ctx: largeCtx } = createSurface(w, h);
  const image = largeCtx.createImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    image.data[i * 4] = shaded[i * 4] ?? 0;
    image.data[i * 4 + 1] = shaded[i * 4 + 1] ?? 0;
    image.data[i * 4 + 2] = shaded[i * 4 + 2] ?? 0;
    image.data[i * 4 + 3] = (shaded[i * 4 + 3] ?? 0) * 255;
  }
  largeCtx.putImageData(image, 0, 0);
  const { surface, ctx } = createSurface(Math.round(w / 2), Math.round(h / 2));
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(large, 0, 0, Math.round(w / 2), Math.round(h / 2));
  return surface;
}
