import type { Pattern } from "../themes";
import { blur, clamp, createSurface, hexToRgb, seededRandom, type Ctx, type Surface } from "./canvas";

/** Patterns are designed on this sheet and drawn at whatever resolution is asked for. */
export const SHEET = { width: 1280, height: 900 } as const;
const { width: W, height: H } = SHEET;
const { sin, cos, PI, abs, min, max } = Math;

/** Two flat inks, split where f crosses zero, with soft edges and a trace of print noise. */
function split(ctx: Ctx, scale: number, a: string, b: string, f: (x: number, y: number) => number): void {
  const w = Math.round(W * scale);
  const h = Math.round(H * scale);
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  const random = seededRandom(7);
  const image = ctx.createImageData(w, h);
  const data = image.data;
  let row = new Float32Array(w + 1);
  let next = new Float32Array(w + 1);
  const fill = (target: Float32Array, y: number): void => {
    for (let x = 0; x <= w; x++) target[x] = f(x / scale, y / scale);
  };
  fill(row, 0);
  for (let y = 0, i = 0; y < h; y++) {
    fill(next, y + 1);
    for (let x = 0; x < w; x++, i += 4) {
      const v = row[x] ?? 0;
      const edge = abs((row[x + 1] ?? 0) - v) + abs((next[x] ?? 0) - v) + 1e-4;
      const t = min(1, max(0, 0.5 + v / edge));
      const noise = (random() - 0.5) * 5;
      data[i] = A[0] + (B[0] - A[0]) * t + noise;
      data[i + 1] = A[1] + (B[1] - A[1]) * t + noise;
      data[i + 2] = A[2] + (B[2] - A[2]) * t + noise;
      data[i + 3] = 255;
    }
    [row, next] = [next, row];
  }
  ctx.putImageData(image, 0, 0);
}

function heartPath(ctx: Ctx, x: number, y: number, size: number, color: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.bezierCurveTo(-5, 5, -11, 1, -11, -5);
  ctx.bezierCurveTo(-11, -11, -3, -12, 0, -6);
  ctx.bezierCurveTo(3, -12, 11, -11, 11, -5);
  ctx.bezierCurveTo(11, 1, 5, 5, 0, 10);
  ctx.fill();
  ctx.restore();
}

/** Crossed threads, like the linen stock used for good stationery. */
function linen(ctx: Ctx, count = 9000): void {
  const random = seededRandom(11);
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = random() < 0.5 ? "#0000000b" : "#ffffff22";
    if (random() < 0.5) ctx.fillRect(random() * W, random() * H, 60, 1);
    else ctx.fillRect(random() * W, random() * H, 1, 60);
  }
}

function satin(ctx: Ctx, scale: number): void {
  const w = Math.round(W * scale);
  const h = Math.round(H * scale);
  const random = seededRandom(3);
  const image = ctx.createImageData(w, h);
  const data = image.data;
  for (let py = 0, i = 0; py < h; py++) {
    for (let px = 0; px < w; px++, i += 4) {
      const x = px / scale;
      const y = py / scale;
      const q = x * 0.0042 + y * 0.0031;
      const v = sin(q * 1.5 + 1.9 * sin(x * 0.0024 - y * 0.0038) + 1) + 0.55 * sin(q * 3.1 + 2.2 * sin(y * 0.0045 + x * 0.001));
      const light = 232 + 13 * v + ((px + py) % 3 ? 0 : -3) + (random() - 0.5) * 5;
      data[i] = light + 7;
      data[i + 1] = light - 4;
      data[i + 2] = light - 1;
      data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
}

function lotusFlower(ctx: Ctx, x: number, y: number, size: number): void {
  const petal = (angle: number, length: number, width: number, inner: string, outer: string): void => {
    ctx.save();
    ctx.rotate(angle);
    const fill = ctx.createLinearGradient(0, 0, 0, -length);
    fill.addColorStop(0, inner);
    fill.addColorStop(1, outer);
    ctx.fillStyle = fill;
    ctx.strokeStyle = "#c4666d66";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-width, -length * 0.3, -width * 0.8, -length * 0.75, 0, -length);
    ctx.bezierCurveTo(width * 0.8, -length * 0.75, width, -length * 0.3, 0, 0);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.strokeStyle = "#c4666d33";
    for (const vein of [-0.3, 0, 0.3]) {
      ctx.moveTo(0, -length * 0.15);
      ctx.quadraticCurveTo(vein * width, -length * 0.55, vein * width * 0.3, -length * 0.88);
    }
    ctx.stroke();
    ctx.restore();
  };
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  for (const a of [-0.42, 0.42, 0]) petal(a, 104, 27, "#f7c9c0", "#e98d92");
  for (const a of [-1.25, 1.25, -0.85, 0.85]) petal(a, 96, 24, "#fbdcd2", "#ee9c9e");
  ctx.fillStyle = "#e8b93f";
  ctx.beginPath();
  ctx.ellipse(0, -34, 15, 11, 0, 0, PI * 2);
  ctx.fill();
  for (const a of [-1.05, 1.05, -0.6, 0.6, 0]) petal(a, 62, 22, "#fff0e8", "#f4b3af");
  ctx.restore();
}

function lotusPond(ctx: Ctx): void {
  ctx.fillStyle = "#24492f";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#8fb38a40";
  ctx.lineWidth = 1.6;
  for (const direction of [1, -1]) {
    for (let offset = -H; offset < W + H; offset += 74) {
      ctx.beginPath();
      for (let t = 0; t <= H; t += 6) ctx.lineTo(offset + direction * t + 7 * sin(t * 0.085), t);
      ctx.stroke();
    }
  }
  const leaf = (x: number, y: number, r: number, color: string): void => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.42, -0.1, 0.25, 6.1);
    ctx.lineTo(x, y);
    ctx.fill();
    ctx.strokeStyle = "#cfe0b033";
    ctx.beginPath();
    for (let a = 0; a < 6; a++) {
      ctx.moveTo(x, y);
      ctx.lineTo(x + r * 0.85 * cos(a), y + r * 0.34 * sin(a));
    }
    ctx.stroke();
  };
  const stem = (x: number, y: number, length: number, size: number): void => {
    ctx.strokeStyle = "#6f8f55";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 10, y - length / 2, x, y - length);
    ctx.stroke();
    lotusFlower(ctx, x, y - length, size);
  };
  for (const [edge, m] of [
    [0, 1],
    [W, -1],
  ] as const) {
    leaf(edge + m * 40, 610, 120, "#35663f");
    stem(edge + m * 70, 640, 150, 0.75);
    stem(edge + m * 210, 660, 70, 1.15);
    leaf(edge + m * 180, 670, 130, "#3f7547");
    leaf(edge + m * 330, 690, 90, "#2f5c39");
    stem(edge + m * 330, 690, 60, 0.6);
  }
}

/** Overlapping arcs. Rows are drawn top to bottom so each row covers the one above it. */
function arcs(size: number, draw: (x: number, y: number) => void): void {
  const rows = Math.ceil(H / (size / 2)) + 3;
  for (let row = 0; row < rows; row++) {
    for (let x = row % 2 ? 0 : -size; x <= W + size; x += size * 2) draw(x, row * (size / 2));
  }
}

function scales(ctx: Ctx, p: Extract<Pattern, { kind: "scales" }>): void {
  const disc = (x: number, y: number, r: number, color: string): void => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, PI * 2);
    ctx.fill();
  };
  arcs(p.size, (x, y) => {
    [1, 0.95, 0.74, 0.69, 0.47, 0.42, 0.2].forEach((r, i) => {
      disc(x, y, p.size * r, i % 2 === 0 ? p.line : i === 3 ? p.ring : p.base);
    });
  });
  linen(ctx, 4000);
}

function fans(ctx: Ctx, p: Extract<Pattern, { kind: "fans" }>): void {
  arcs(p.size, (x, y) => {
    ctx.fillStyle = p.base;
    ctx.strokeStyle = p.line;
    ctx.beginPath();
    ctx.arc(x, y, p.size, 0, PI * 2);
    ctx.fill();
    ctx.lineWidth = p.size * 0.045;
    ctx.stroke();
    ctx.lineWidth = p.size * 0.016;
    ctx.beginPath();
    ctx.arc(x, y, p.size * 0.88, 0, PI * 2);
    ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i <= 12; i++) {
      const a = PI + (PI * i) / 12;
      ctx.moveTo(x + cos(a) * p.size * 0.3, y + sin(a) * p.size * 0.3);
      ctx.lineTo(x + cos(a) * p.size * 0.86, y + sin(a) * p.size * 0.86);
    }
    ctx.stroke();
    ctx.fillStyle = p.line;
    ctx.beginPath();
    ctx.arc(x, y, p.size * 0.26, 0, PI * 2);
    ctx.fill();
  });
  linen(ctx, 3000);
}

function gingham(ctx: Ctx, p: Extract<Pattern, { kind: "gingham" }>): void {
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = p.fg;
  ctx.globalAlpha = 0.5;
  for (let x = 0; x < W; x += p.size * 2) ctx.fillRect(x, 0, p.size, H);
  for (let y = 0; y < H; y += p.size * 2) ctx.fillRect(0, y, W, p.size);
  // A fine twill, so the cloth looks woven and not printed.
  ctx.globalAlpha = 0.09;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let o = -H; o < W; o += 4) {
    ctx.moveTo(o, 0);
    ctx.lineTo(o + H, H);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
  linen(ctx, 7000);
}

function clouds(ctx: Ctx, p: Extract<Pattern, { kind: "clouds" }>): void {
  ctx.fillStyle = p.sky;
  ctx.fillRect(0, 0, W, H);
  const lobes = [
    [-0.31, 0.02, 0.12],
    [-0.16, -0.07, 0.17],
    [0.05, -0.12, 0.2],
    [0.24, -0.03, 0.14],
    [0.36, 0.03, 0.09],
  ] as const;
  const cloud = (x: number, y: number, s: number, flip: number): void => {
    const shape = (dy: number, color: string): void => {
      ctx.fillStyle = color;
      ctx.beginPath();
      for (const [lx, ly, r] of lobes) {
        ctx.moveTo(x + flip * lx * s + r * s, y + ly * s + dy);
        ctx.arc(x + flip * lx * s, y + ly * s + dy, r * s, 0, PI * 2);
      }
      ctx.roundRect(x - 0.43 * s, y - 0.06 * s + dy, 0.88 * s, 0.18 * s, 0.09 * s);
      ctx.fill();
    };
    shape(s * 0.035, p.shade);
    shape(0, p.cloud);
  };
  let row = 0;
  for (let y = p.size * 0.2; y < H + p.size; y += p.size * 0.52, row++) {
    for (let x = row % 2 ? 0 : p.size * 0.66, i = row; x < W + p.size; x += p.size * 1.32, i++) {
      cloud(x, y, p.size * (i % 3 === 0 ? 0.62 : 0.92), i % 2 ? 1 : -1);
    }
  }
  linen(ctx, 5000);
}

export function drawPattern(pattern: Pattern, scale: number): Surface {
  const { surface, ctx } = createSurface(Math.round(W * scale), Math.round(H * scale));
  const vector = (draw: () => void): void => {
    ctx.scale(scale, scale);
    draw();
  };
  switch (pattern.kind) {
    case "satin":
      satin(ctx, scale);
      break;
    case "hearts":
      vector(() => {
        ctx.fillStyle = pattern.bg;
        ctx.fillRect(0, 0, W, H);
        linen(ctx);
        for (let row = 0, y = 40; y < H + 40; y += pattern.pitch * 0.66, row++) {
          for (let x = row % 2 ? pattern.pitch / 2 : 0; x < W + 40; x += pattern.pitch) {
            heartPath(ctx, x + 24, y, pattern.scale, pattern.fg);
          }
        }
      });
      break;
    case "waves":
      split(ctx, scale, pattern.a, pattern.b, (x, y) =>
        sin(((x + 15 * sin(y * 0.043) + 5 * sin(y * 0.017 + 1)) * 2 * PI) / pattern.period),
      );
      break;
    case "swirls":
      split(ctx, scale, pattern.a, pattern.b, (x, y) =>
        sin(6.6 * (sin(x * 0.0062 + 1.3 * sin(y * 0.0056)) + sin(y * 0.0073 + 1.2 * sin(x * 0.0058 + 1))) + 0.6) - 0.2,
      );
      break;
    case "checks":
      split(ctx, scale, pattern.a, pattern.b, (x, y) =>
        sin(((x + 70 * sin(y * 0.0068) + 26 * sin(x * 0.006)) * PI) / 128) *
        sin(((y + 48 * sin(x * 0.0056 + 0.6) + 20 * sin(y * 0.007)) * PI) / 128),
      );
      break;
    case "lotus":
      vector(() => lotusPond(ctx));
      break;
    case "pinstripe":
      split(ctx, scale, pattern.a, pattern.b, (x, y) => sin(((y + 3 * sin(x * 0.02)) * 2 * PI) / pattern.period));
      break;
    case "cabana":
      split(ctx, scale, pattern.a, pattern.b, (x, y) => sin(((x + 2.5 * sin(y * 0.011)) * 2 * PI) / pattern.period));
      vector(() => linen(ctx, 9000));
      break;
    case "scales":
      vector(() => scales(ctx, pattern));
      break;
    case "fans":
      vector(() => fans(ctx, pattern));
      break;
    case "gingham":
      vector(() => gingham(ctx, pattern));
      break;
    case "clouds":
      vector(() => clouds(ctx, pattern));
      break;
    case "houndstooth": {
      // Woven the way the real cloth is: four dark and four light threads each way, in a 2/2 twill.
      const thread = pattern.size / 8;
      const mod = (value: number, by: number): number => ((value % by) + by) % by;
      split(ctx, scale, pattern.a, pattern.b, (x, y) => {
        const u = x / thread;
        const v = y / thread;
        const warpOnTop = mod(u + v, 4) < 2;
        const position = mod(warpOnTop ? u : v, 8);
        return position < 4 ? 0.5 : -0.5;
      });
      vector(() => linen(ctx, 6000));
      break;
    }
  }
  return surface;
}

/** A seamless transparent tile of cotton-paper tooth and stray fibres, lit from the top left. */
export function drawGrain(size: number): Surface {
  const { surface, ctx } = createSurface(size, size);
  const random = seededRandom(23);
  const noise = Float32Array.from({ length: size * size }, () => random());
  const fine = blur(noise, size, size, 1, 2, true);
  const broad = blur(noise, size, size, 4, 2, true);
  const height = fine.map((value, i) => value + (broad[i] ?? 0) * 3.4);
  const image = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const j = ((y + 2) % size) * size + ((x + 2) % size);
      const slope = (height[i] ?? 0) - (height[j] ?? 0);
      const shade = slope > 0 ? 255 : 0;
      image.data[i * 4] = shade;
      image.data[i * 4 + 1] = shade;
      image.data[i * 4 + 2] = shade;
      image.data[i * 4 + 3] = clamp(abs(slope) * (slope > 0 ? 95 : 62), 0, 40);
    }
  }
  ctx.putImageData(image, 0, 0);
  ctx.lineWidth = 0.9;
  for (let i = 0; i < 90; i++) {
    const x = 20 + random() * (size - 40);
    const y = 20 + random() * (size - 40);
    const a = random() * PI * 2;
    const length = 6 + random() * 14;
    ctx.strokeStyle = random() < 0.5 ? "#ffffff30" : "#0000001a";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + cos(a) * length * 0.6 + 4, y + sin(a) * length * 0.6, x + cos(a) * length, y + sin(a) * length);
    ctx.stroke();
  }
  return surface;
}
