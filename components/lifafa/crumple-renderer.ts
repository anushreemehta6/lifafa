/**
 * Crumples a picture of the envelope into a paper ball. The sheet is a fine mesh; the graphics card
 * folds it along random creases and wraps it around a ball, and lights every facet separately.
 */
import { hexToRgb } from "@/lib/patterns/canvas";

const COLUMNS = 210;
const ROWS = 140;

/** Drawing area in envelope units: the envelope with room around it. */
export const CRUMPLE_VIEW = { x: -60, y: -80, width: 720, height: 560 } as const;

const { abs, cos, hypot, max, min, sin, sqrt } = Math;
type Vector = readonly [number, number, number];

const random = (n: number): number => {
  const x = sin(n * 91.3458) * 47453.5453;
  return x - Math.floor(x);
};
const unit = (x: number, y: number, z: number): Vector => {
  const length = hypot(x, y, z);
  return [x / length, y / length, z / length];
};
/** A zigzag between -1 and 1: sharp ridges with flat paper between them. */
const fold = (x: number): number => abs(x - Math.floor(x) - 0.5) * 4 - 1;

/** Straight folds across the sheet: direction, distance from the centre, strength. */
const CREASES = [
  [0.88, 0.47, -95, 0.3],
  [0.95, -0.31, 60, -0.34],
  [-0.36, 0.93, 40, 0.42],
  [0.52, 0.85, -30, -0.36],
  [0.79, -0.61, 185, 0.32],
  [0.98, 0.17, -210, -0.34],
  [0.17, 0.98, -118, 0.3],
  [-0.64, 0.77, -150, -0.28],
] as const;

const creases = (x: number, y: number): number =>
  CREASES.reduce((height, [dx, dy, offset, strength]) => height + abs(x * dx + y * dy - offset) * strength, 34);

const pleats = (x: number, y: number): number =>
  fold(x * 0.0058 + y * 0.0031 + 0.13) + 0.8 * fold(x * -0.0041 + y * 0.0083 + 0.42) + 0.55 * fold(x * 0.0102 - y * 0.0067 + 0.77);

/** The flat faces of a lumpy solid, which is what squeezed paper turns into. */
const FACES = Array.from({ length: 60 }, (_, n) => {
  const y = 1 - (n + 0.5) / 30;
  const a = n * 2.39996 + random(n) * 0.9;
  const r = sqrt(max(0, 1 - y * y));
  return { normal: unit(r * cos(a), y + (random(n + 9) - 0.5) * 0.25, r * sin(a)), distance: 0.82 + 0.3 * random(n + 50) };
});

/** Long valleys pressed across those faces. */
const VALLEYS = Array.from({ length: 12 }, (_, i) => {
  const n = i + 100;
  return {
    across: unit(random(n) - 0.5, random(n + 20) - 0.5, random(n + 40) - 0.5),
    offset: (random(n + 80) - 0.5) * 0.9,
    strength: (random(n + 60) - 0.42) * 0.62,
  };
});

const dot = ([x, y, z]: Vector, dx: number, dy: number, dz: number): number => x * dx + y * dy + z * dz;

/** Per point: place on the sheet, place on the ball, buckle, sideways shift, unevenness, hollow. */
const FIELDS = 11;

/** Works out every point's journey once. The graphics card then only has to blend between them. */
let mesh: Float32Array<ArrayBuffer> | undefined;
function getMesh(): Float32Array<ArrayBuffer> {
  mesh ??= createMesh();
  return mesh;
}

function createMesh(): Float32Array<ArrayBuffer> {
  const mesh = new Float32Array((COLUMNS + 1) * (ROWS + 1) * FIELDS);
  for (let row = 0, i = 0; row <= ROWS; row++) {
    for (let column = 0; column <= COLUMNS; column++, i += FIELDS) {
      const u = column / COLUMNS;
      const v = row / ROWS;
      const x = (u - 0.5) * 600;
      const y = (v - 0.5) * 400;
      const reach = hypot(x / 300, y / 200);
      const around = min(reach * 2.15, 3.05);
      const way = reach > 1e-4 ? sin(around) / reach : 0;
      const [dx, dy, dz] = [(x / 300) * way, (y / 200) * way, cos(around)];
      let nearest = 0;
      for (const face of FACES) nearest = max(nearest, dot(face.normal, dx, dy, dz) / face.distance);
      let hollow = 0;
      for (const valley of VALLEYS) hollow += valley.strength * abs(dot(valley.across, dx, dy, dz) - valley.offset);
      hollow += 0.05 * fold((dx * 0.9 + dy * 0.5 - dz * 0.3) * 1.3 + 0.2);
      hollow += 0.045 * fold((dx * -0.4 + dy * 0.9 + dz * 0.5) * 1.7 + 0.6);
      hollow += 0.03 * fold((dx * 0.3 - dy * 0.7 + dz * 0.8) * 2.6 + 0.4);
      const radius = 101 * (1 / nearest + hollow);
      mesh.set(
        [
          u,
          v,
          dx * radius * 1.1,
          dy * radius * 0.97,
          dz * radius,
          creases(x, y) * 1.25 + pleats(x, y) * 17,
          fold(x * 0.0031 + y * 0.0107 + 0.2) * 13,
          fold(x * 0.0089 - y * 0.0042 + 0.6) * 13,
          0.09 * pleats(y * 1.3 + 40, x * 1.3 + 40),
          hollow,
          min(reach / 1.42, 1),
        ],
        i,
      );
    }
  }
  return mesh;
}

const VERTEX = `#version 300 es
precision highp float;
in vec2 corner;
in vec3 ball;
in vec3 buckle;
in vec3 trait;
uniform float progress;
uniform vec4 view;
out vec2 uv;
out vec3 surface;
out float hollow;

mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }

void main() {
  uv = corner;
  hollow = trait.y;
  vec2 p = (corner - .5) * vec2(600., 400.);
  // Corners and edges give way before the middle does, and never evenly.
  float t = clamp(progress * 1.6 - .5 * (1. - trait.z) + trait.x * smoothstep(0., .3, progress), 0., 1.);
  float wrap = t * t * (3. - 2. * t);
  float squeeze = smoothstep(0., .42, progress) * (1. - .38 * smoothstep(.45, .85, progress));

  vec3 sheet = vec3(p * (1. - .32 * progress), buckle.x * squeeze * smoothstep(0., .25, progress));
  // Never a perfect ball: some of the buckled sheet always shows through.
  vec3 pos = mix(sheet, ball, wrap * .87);
  pos.xy += squeeze * buckle.yz;
  pos.xy = turn(-.55 * wrap) * pos.xy;
  pos.yz = turn(.32 * wrap) * pos.yz;

  // The ball drops the last little way and bounces once.
  float land = clamp((progress - .72) / .28, 0., 1.);
  float bounce = land < .5 ? land * land * 4. : 1. - .16 * sin((land - .5) * 6.2832);
  pos.y += 74. * bounce;

  surface = pos;
  vec2 screen = pos.xy * 1500. / (1500. - pos.z) + vec2(300., 200.);
  vec2 clip = (screen - view.xy) / view.zw * 2. - 1.;
  gl_Position = vec4(clip.x, -clip.y, -pos.z / 700., 1.);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 uv;
in vec3 surface;
in float hollow;
uniform sampler2D picture;
uniform vec3 inside;
uniform float progress;
out vec4 color;

/** Fine lines left where the paper was folded: a light ridge beside a dark valley. */
float wrinkles(vec2 p) {
  float h = 0.;
  for (int i = 0; i < 9; i++) {
    float n = float(i);
    float a = n * 2.4 + .3;
    float bend = 5. * sin(dot(p, vec2(-sin(a), cos(a))) * .02 + n);
    float x = fract((dot(p, vec2(cos(a), sin(a))) + bend) / (74. + 19. * n) + n * .37) - .5;
    float w = 1.3 / (74. + 19. * n);
    h += smoothstep(w, 0., abs(x - w)) - smoothstep(w, 0., abs(x + w));
  }
  return h;
}

void main() {
  vec4 print = texture(picture, uv);
  if (print.a < .5) discard;
  vec3 n = normalize(cross(dFdx(surface), dFdy(surface)));
  if (n.z < 0.) n = -n;
  vec3 light = normalize(vec3(-.45, -.62, .64));
  float lit = max(dot(n, light), 0.);
  float shade = .4 + .78 * lit + .06 * n.z;
  shade *= 1. + (.8 * clamp(hollow, -.35, .3) + .2 * wrinkles(uv * vec2(600., 400.))) * smoothstep(0., .4, progress);
  vec3 base = gl_FrontFacing ? print.rgb / print.a : inside;
  vec3 shaded = base * shade + vec3(.1) * pow(lit, 10.);
  color = vec4(mix(base, shaded, smoothstep(0., .14, progress)), 1.);
}`;

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("Could not create a shader");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader) ?? "Shader failed to compile");
  }
  return shader;
}

export interface CrumpleRenderer {
  /** Draws once and waits until the graphics card has really finished, so the first moving frame is not late. */
  warmUp: () => Promise<void>;
  draw: (progress: number) => void;
  dispose: () => void;
}

/** Returns null when the browser has no WebGL 2. */
export function createCrumpleRenderer(
  canvas: HTMLCanvasElement,
  picture: TexImageSource,
  insideColor: string,
): CrumpleRenderer | null {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
  if (!gl) return null;
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) ?? "Shader failed to link");
  }
  gl.useProgram(program);

  const indices = new Uint16Array(COLUMNS * ROWS * 6);
  for (let y = 0, i = 0; y < ROWS; y++) {
    for (let x = 0; x < COLUMNS; x++) {
      const a = y * (COLUMNS + 1) + x;
      const b = a + COLUMNS + 1;
      indices.set([a, b, a + 1, a + 1, b, b + 1], i);
      i += 6;
    }
  }
  const vertexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, getMesh(), gl.STATIC_DRAW);
  let offset = 0;
  for (const [name, count] of [
    ["corner", 2],
    ["ball", 3],
    ["buckle", 3],
    ["trait", 3],
  ] as const) {
    const location = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, count, gl.FLOAT, false, FIELDS * 4, offset);
    offset += count * 4;
  }
  const indexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const [r, g, b] = hexToRgb(insideColor);
  gl.uniform3f(gl.getUniformLocation(program, "inside"), (r / 255) * 0.93, (g / 255) * 0.93, (b / 255) * 0.93);
  gl.uniform4f(gl.getUniformLocation(program, "view"), CRUMPLE_VIEW.x, CRUMPLE_VIEW.y, CRUMPLE_VIEW.width, CRUMPLE_VIEW.height);
  const progressLocation = gl.getUniformLocation(program, "progress");
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0, 0, 0, 0);

  const draw = (progress: number): void => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(progressLocation, progress);
    gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
  };

  return {
    draw,
    warmUp: async () => {
      draw(0);
      const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!fence) return;
      gl.flush();
      while (!gl.isContextLost()) {
        const status = gl.clientWaitSync(fence, 0, 0);
        if (status === gl.ALREADY_SIGNALED || status === gl.CONDITION_SATISFIED || status === gl.WAIT_FAILED) break;
        await new Promise((resolve) => setTimeout(resolve, 16));
      }
      gl.deleteSync(fence);
    },
    dispose: () => {
      gl.deleteTexture(texture);
      gl.deleteBuffer(vertexBuffer);
      gl.deleteBuffer(indexBuffer);
      gl.deleteProgram(program);
    },
  };
}
