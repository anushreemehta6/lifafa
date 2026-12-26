import type { FlapShape } from "@/lib/themes";

/** Outlines on a 600 x 400 envelope. Top flaps hang from y = 0, exactly as they look when shut. */
export const ENVELOPE = { width: 600, height: 400 } as const;

export const BACK_PANEL = "M8 0H592Q600 0 600 8V392Q600 400 592 400H8Q0 400 0 392V8Q0 0 8 0Z";

export const TOP_FLAPS: Record<FlapShape, string> = {
  diagonal: "M0 0H600V70L36 262Q0 274 0 240Z",
  point: "M0 0H600L326 238Q300 260 274 238Z",
  round: "M0 0H600C596 150 450 252 300 252C150 252 4 150 0 0Z",
  bat: "M0 0H600L572 92Q528 66 492 134Q440 104 398 188Q346 166 300 258Q254 166 202 188Q160 104 108 134Q72 66 28 92Z",
  scallop: "M0 0H600C592 112 474 96 396 146C348 176 326 190 300 238C274 190 252 176 204 146C126 96 8 112 0 0Z",
  square: "M0 0H600L494 186Q486 200 468 200H132Q114 200 106 186Z",
  stepped: "M0 0H600L574 64H528L500 122H450L420 178H368L332 234Q300 262 268 234L232 178H180L150 122H100L72 64H26Z",
};

interface Body {
  left: string;
  right: string;
  bottom: string;
}

const CORNERED: Body = {
  left: "M0 5L288 198Q299 206 288 214L0 397Z",
  right: "M600 5L312 198Q301 206 312 214L600 397Z",
  bottom: "M8 400Q0 400 1 396L276 190Q300 172 324 190L599 396Q600 400 592 400Z",
};

const POCKET: Body = {
  left: "M0 70L64 84V382L0 397Z",
  right: "M600 70L536 84V382L600 397Z",
  bottom: "M0 62H600V392Q600 400 592 400H8Q0 400 0 392Z",
};

/** The diagonal flap belongs to a straight-topped pocket envelope. The others have four corners folded in. */
export const bodyFor = (flap: FlapShape): Body => (flap === "diagonal" ? POCKET : CORNERED);

/** An uneven torn line across the envelope, always the same for the same seed. */
export function tornEdge(baseline: number, roughness: number, seed: number): string {
  const points: string[] = [];
  for (let x = -12; x <= 612; x += 6) {
    const wave = Math.sin(x * 0.012 + seed) * 7 + Math.sin(x * 0.041 + seed * 2.1) * 3.4;
    const fray = Math.sin(x * 12.9898 + seed * 78.233) * 43758.5453;
    points.push(`${x} ${(baseline + wave + (fray - Math.floor(fray) - 0.5) * roughness).toFixed(1)}`);
  }
  return points.join("L");
}
