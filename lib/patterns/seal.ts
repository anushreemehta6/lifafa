/** Wax seals and puffy stickers, drawn as height maps and lit from the top left. */
import type { Closure, WaxMark } from "../themes";
import { blur, clamp, createSurface, hexToRgb, mix, seededRandom, smoothstep, type Surface } from "./canvas";

/** Size in envelope units. The picture is centred on 300, 235. */
export const SEAL_SIZE = 140;
const HALF = SEAL_SIZE / 2;
const { sin, cos, PI, abs, atan2, hypot, max, sqrt } = Math;

const MARKS: Record<WaxMark, string> = {
  heart: "M0 27C-12 15 -28 7 -28 -9C-28 -25 -8 -29 0 -14C8 -29 28 -25 28 -9C28 7 12 15 0 27Z",
  moon: "M12 -27A28 28 0 1 0 28 15A24 24 0 0 1 12 -27Z",
  star: "M0 -29L8 -9L29 -8L12 5L18 26L0 14L-18 26L-12 5L-29 -8L-8 -9Z",
  blossom:
    "M0 -6C-13 -14 -9 -29 0 -25C9 -29 13 -14 0 -6ZM5.700 -1.900C9.300 -16.700 24.800 -17.500 23.800 -7.700C30.400 -.300 17.300 6.800 5.700 -1.900ZM3.500 4.900C18.700 3.700 24.300 18.200 14.700 20.200C9.700 28.800 -1 18.400 3.500 4.900ZM-3.500 4.900C1 18.400 -9.700 28.800 -14.700 20.200C-24.300 18.200 -18.700 3.700 -3.500 4.900ZM-5.700 -1.900C-17.300 6.800 -30.400 -.300 -23.800 -7.700C-24.800 -17.500 -9.300 -16.700 -5.700 -1.900Z",
};

interface Relief {
  height: Float32Array;
  /** 0 outside the object, 1 inside. */
  mask: Float32Array;
  color: (x: number, y: number, index: number) => readonly [number, number, number];
  steepness: number;
  gloss: number;
  shine: number;
  shadow: number;
}

function wax(size: number, scale: number, colorHex: string, mark: WaxMark): Relief {
  const { ctx } = createSurface(size, size);
  ctx.translate(size / 2, size / 2);
  ctx.scale(scale, scale);
  ctx.fillStyle = "#fff";
  ctx.fill(new Path2D(MARKS[mark]));
  const pixels = ctx.getImageData(0, 0, size, size).data;
  const stamp = new Float32Array(size * size);
  for (let i = 0; i < stamp.length; i++) stamp[i] = (pixels[i * 4 + 3] ?? 0) / 255;
  const pressed = blur(stamp, size, size, Math.max(1, Math.round(scale * 0.8)), 2);

  const height = new Float32Array(size * size);
  const mask = new Float32Array(size * size);
  for (let i = 0; i < height.length; i++) {
    const x = ((i % size) + 0.5) / scale - HALF;
    const y = (Math.floor(i / size) + 0.5) / scale - HALF;
    const a = atan2(y, x);
    const r = hypot(x, y);
    // Wax never spreads into a perfect circle.
    const edge = 54 + 2.8 * sin(a * 3 + 0.6) + 2 * sin(a * 5 + 2) + 1.1 * sin(a * 8 + 1);
    mask[i] = clamp((edge - r) * scale + 0.5);
    const t = clamp((r - 38) / (edge - 38));
    const rim = r > 38 ? sqrt(max(0, 1 - (t * 1.6 - 0.6) ** 2)) : 0;
    const well = smoothstep(43, 38.5, r);
    const lumps = 0.35 * sin(x * 0.16 + sin(y * 0.12)) + 0.3 * sin(y * 0.19 + 2);
    height[i] = mix(rim * 7.4 + lumps * 0.8, 2.2 + lumps * 0.25, well) + (pressed[i] ?? 0) * 3.6 * well;
  }
  const base = hexToRgb(colorHex);
  return {
    height: blur(height, size, size, 1, 1),
    mask,
    color: (x, y, i) => {
      const cloudy = 1 + 0.05 * sin(x * 0.09 + 2 * sin(y * 0.07));
      const deep = 1 + (pressed[i] ?? 0) * 0.12;
      return [base[0] * cloudy * deep, base[1] * cloudy * deep, base[2] * cloudy * deep];
    },
    steepness: 0.62,
    gloss: 30,
    shine: 0.6,
    shadow: 0.42,
  };
}

function daisy(size: number, scale: number, mainHex: string, centreHex: string): Relief {
  const petals = 11;
  const main = hexToRgb(mainHex);
  const centre = hexToRgb(centreHex);
  const height = new Float32Array(size * size);
  const mask = new Float32Array(size * size);
  const isCentre = new Uint8Array(size * size);
  const random = seededRandom(5);
  const seeds = Array.from({ length: 70 }, (_, i) => {
    const r = 19 * sqrt((i + 0.5) / 70);
    const a = i * 2.39996;
    return [r * cos(a), r * sin(a), random()] as const;
  });
  for (let i = 0; i < height.length; i++) {
    const x = ((i % size) + 0.5) / scale - HALF;
    const y = (Math.floor(i / size) + 0.5) / scale - HALF;
    let best = 0;
    let cover = 0;
    for (let k = 0; k < petals; k++) {
      const a = (k * 2 * PI) / petals - PI / 2;
      const along = x * cos(a) + y * sin(a) - 37;
      const across = -x * sin(a) + y * cos(a);
      const taper = 14.5 + along * 0.09;
      const d = hypot(along / 26, across / taper);
      cover = max(cover, clamp((1 - d) * taper * scale + 0.5));
      if (d < 1) {
        const groove = 0.9 * Math.exp(-((across / 1.7) ** 2)) * smoothstep(24, -8, along);
        best = max(best, 5.2 * sqrt(1 - d * d) - groove + (k % 2) * 0.35);
      }
    }
    const r = hypot(x, y);
    cover = max(cover, clamp((20.5 - r) * scale + 0.5));
    if (r < 20.5) {
      isCentre[i] = 1;
      let bump = 0;
      for (const [sx, sy, lift] of seeds) {
        const d2 = (x - sx) ** 2 + (y - sy) ** 2;
        if (d2 < 4) bump = max(bump, (0.8 + lift * 0.5) * sqrt(1 - d2 / 4));
      }
      best = 4.4 + 5 * sqrt(max(0, 1 - (r / 20.5) ** 2)) + bump;
    }
    height[i] = best;
    mask[i] = cover;
  }
  return {
    height: blur(height, size, size, 1, 1),
    mask,
    color: (x, y, i) => {
      if (isCentre[i]) return centre;
      const depth = mix(0.86, 1, smoothstep(20, 44, hypot(x, y)));
      return [main[0] * depth, main[1] * depth, main[2] * depth];
    },
    steepness: 0.5,
    gloss: 34,
    shine: 0.42,
    shadow: 0.34,
  };
}

function shell(size: number, scale: number, mainHex: string, centreHex: string): Relief {
  const main = hexToRgb(mainHex);
  const blush = hexToRgb(centreHex);
  const height = new Float32Array(size * size);
  const mask = new Float32Array(size * size);
  const ribs = 9;
  const polar = (x: number, y: number): readonly [number, number] => [atan2(x, 42 - y), hypot(x, 42 - y)];
  const reach = 1.16;
  const edgeAt = (a: number): number => 90 * max(0, cos(a * 0.62)) ** 0.9 + 3.2 * abs(cos((a / reach) * (ribs / 2) * PI));
  for (let i = 0; i < height.length; i++) {
    const x = ((i % size) + 0.5) / scale - HALF;
    const y = (Math.floor(i / size) + 0.5) / scale - HALF;
    const [a, r] = polar(x, y);
    const edge = edgeAt(a);
    const inFan = clamp((edge - r) * scale + 0.5) * clamp((reach - abs(a)) * r * scale + 0.5);
    const hinge = clamp((9 - abs(y - 41)) * scale + 0.5) * clamp((19 - abs(x)) * scale + 0.5);
    mask[i] = max(inFan, hinge);
    const t = r / edge;
    const dome = 9 * sqrt(max(0, 1 - (t * 1.25 - 0.55) ** 2)) * sqrt(max(0, 1 - (a / reach) ** 2 * 0.8));
    const rib = 2.7 * abs(cos((a / reach) * (ribs / 2) * PI)) * smoothstep(0.08, 0.5, t);
    const growth = 0.5 * sin(t * 30) * smoothstep(0.35, 0.6, t);
    height[i] = inFan > 0 ? dome + rib + growth : 2.4;
  }
  return {
    height: blur(height, size, size, 1, 1),
    mask,
    color: (x, y) => {
      const [a, r] = polar(x, y);
      if (abs(a) > reach) return blush;
      const t = r / edgeAt(a);
      const tint = 0.62 * smoothstep(0.75, 0.1, t) + 0.28 * smoothstep(0.03, 0, abs(t - 0.72)) + 0.22 * smoothstep(0.04, 0, abs(t - 0.9));
      return [mix(main[0], blush[0], tint), mix(main[1], blush[1], tint), mix(main[2], blush[2], tint)];
    },
    steepness: 0.5,
    gloss: 30,
    shine: 0.4,
    shadow: 0.34,
  };
}

export function drawSeal(closure: Exclude<Closure, { kind: "bow" }>, outputScale: number): Surface {
  const scale = outputScale;
  const size = Math.round(SEAL_SIZE * scale);
  const relief =
    closure.kind === "wax"
      ? wax(size, scale, closure.wax, closure.mark)
      : closure.shape === "daisy"
        ? daisy(size, scale, closure.main, closure.centre)
        : shell(size, scale, closure.main, closure.centre);

  const shift = Math.round(4 * scale);
  const cast = new Float32Array(size * size);
  for (let y = shift; y < size; y++) {
    for (let x = 0; x < size; x++) cast[y * size + x] = relief.mask[(y - shift) * size + x] ?? 0;
  }
  const shadow = blur(cast, size, size, Math.round(2.4 * scale), 2);

  const { surface, ctx } = createSurface(size, size);
  const image = ctx.createImageData(size, size);
  const at = (x: number, y: number): number =>
    relief.height[clamp(y, 0, size - 1) * size + clamp(x, 0, size - 1)] ?? 0;
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const i = py * size + px;
      const inside = relief.mask[i] ?? 0;
      const dark = (shadow[i] ?? 0) * relief.shadow;
      let [r, g, b] = [22, 8, 8];
      if (inside > 0) {
        const k = relief.steepness * scale;
        const nx = (at(px - 1, py) - at(px + 1, py)) * k * 0.5;
        const ny = (at(px, py - 1) - at(px, py + 1)) * k * 0.5;
        const n = hypot(nx, ny, 1);
        const lit = (nx * -0.45 + ny * -0.6 + 0.66) / n;
        const half = max(0, (nx * -0.27 + ny * -0.37 + 0.89) / n);
        const spec = half ** relief.gloss * relief.shine * smoothstep(0.02, 0.35, hypot(nx, ny));
        const light = 0.5 + 0.74 * max(0, lit);
        const bounce = max(0, (nx * 0.5 + ny * 0.7) / n) * 0.12;
        const x = (px + 0.5) / scale - HALF;
        const y = (py + 0.5) / scale - HALF;
        const color = relief.color(x, y, i);
        [r, g, b] = [0, 1, 2].map((c) => mix((color[c] ?? 0) * (light + bounce), 255, clamp(spec))) as [number, number, number];
      }
      const alpha = inside + dark * (1 - inside);
      const blend = alpha > 0 ? inside / alpha : 0;
      image.data[i * 4] = mix(22, r, blend);
      image.data[i * 4 + 1] = mix(8, g, blend);
      image.data[i * 4 + 2] = mix(8, b, blend);
      image.data[i * 4 + 3] = alpha * 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return surface;
}
