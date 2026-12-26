export type Surface = OffscreenCanvas | HTMLCanvasElement;
export type Ctx = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;
export type Rgb = readonly [number, number, number];

export function createSurface(width: number, height: number): { surface: Surface; ctx: Ctx } {
  if (typeof OffscreenCanvas !== "undefined") {
    const surface = new OffscreenCanvas(width, height);
    // These pictures are read straight back, so keep them in memory and off the graphics card.
    const ctx = surface.getContext("2d", { willReadFrequently: true });
    if (ctx) return { surface, ctx };
  }
  if (typeof document === "undefined") throw new Error("This browser cannot draw patterns in a worker");
  const surface = document.createElement("canvas");
  surface.width = width;
  surface.height = height;
  const ctx = surface.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("This browser cannot draw on a canvas");
  return { surface, ctx };
}

export function toBlob(surface: Surface, type: "image/jpeg" | "image/png"): Promise<Blob> {
  const quality = 0.92;
  if ("convertToBlob" in surface) return surface.convertToBlob({ type, quality });
  return new Promise((resolve, reject) => {
    surface.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not encode a pattern"))), type, quality);
  });
}

export function hexToRgb(hex: string): Rgb {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

export const clamp = (value: number, low = 0, high = 1): number => Math.min(high, Math.max(low, value));

export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

export const smoothstep = (low: number, high: number, value: number): number => {
  const t = clamp((value - low) / (high - low));
  return t * t * (3 - 2 * t);
};

/** Seeded random numbers, so a pattern looks the same every time it is drawn. */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Repeated box blur on a single-channel buffer. `wrap` keeps a tile seamless. */
export function blur(source: Float32Array, width: number, height: number, radius: number, passes = 2, wrap = false): Float32Array {
  let from = source.slice();
  let to = new Float32Array(source.length);
  const size = radius * 2 + 1;
  const at = (index: number, length: number): number =>
    wrap ? (index + length) % length : index < 0 ? 0 : index >= length ? length - 1 : index;
  for (let pass = 0; pass < passes; pass++) {
    for (let y = 0; y < height; y++) {
      let sum = 0;
      for (let k = -radius; k <= radius; k++) sum += from[y * width + at(k, width)] ?? 0;
      for (let x = 0; x < width; x++) {
        to[y * width + x] = sum / size;
        sum += (from[y * width + at(x + radius + 1, width)] ?? 0) - (from[y * width + at(x - radius, width)] ?? 0);
      }
    }
    [from, to] = [to, from];
    for (let x = 0; x < width; x++) {
      let sum = 0;
      for (let k = -radius; k <= radius; k++) sum += from[at(k, height) * width + x] ?? 0;
      for (let y = 0; y < height; y++) {
        to[y * width + x] = sum / size;
        sum += (from[at(y + radius + 1, height) * width + x] ?? 0) - (from[at(y - radius, height) * width + x] ?? 0);
      }
    }
    [from, to] = [to, from];
  }
  return from;
}
