import {
  BufferAttribute, BufferGeometry, Camera, DoubleSide, Group, LinearSRGBColorSpace, Matrix3, Mesh, NoBlending, ShaderMaterial, Vector2, Vector3,
  Vector4, WebGLRenderer,
} from 'three';
import { STROKE, WAVE, type Point } from '../mark/geometry';

export const BOXES = 24;
/** Lines from the middle of a stroke to its edge once the figure has gathered; the first runs half a step off the middle. */
export const EDGE = 4;

const TOP = 50;
const FOOT = 24;
const SIDE = 230;

const num = (v: number) => v.toFixed(3);
const vec = ([x, y]: Point) => `vec2(${num(x)}, ${num(y)})`;
const { head, hub, limbs } = WAVE;

const shape = /* glsl */ `
#define BOXES ${BOXES}
uniform vec4 uBox[BOXES];
uniform int uCount;
/* The mark's place in the window: middle, pixels per unit, and the point of the mark found there. */
uniform vec4 uNear;
uniform vec4 uEnd;
uniform vec2 uPitch;
uniform vec2 uSway;
uniform float uSplit;
uniform float uTime;
uniform vec2 uSize;
uniform vec3 eye;
uniform mat3 spin;
uniform float rise;
uniform float land;
uniform float slew;

#ifdef LAND
#define END(y) true
#else
#define END(y) ((y) > uSplit)
#endif

float limb(vec2 p, vec2 tip) {
  vec2 a = p - ${vec(hub)}, b = tip - ${vec(hub)};
  return length(a - b * clamp(dot(a, b) / dot(b, b), 0.0, 1.0));
}

/* True distance near the ring; towards the middle of the 0 the lines stay ovals like it. */
float ring(vec2 p) {
  const vec2 r = vec2(${num(head.rx)}, ${num(head.ry)});
  p -= ${vec(head.at)};
  float k = length(p / r);
  float d = k * abs(k - 1.0) / max(length(p / (r * r)), 1e-4);
  float oval = r.x * (1.0 - k);
  return k < 1.0 ? mix(d, oval, smoothstep(4.0, 15.0, oval)) : d;
}

/* Distance to the lines of the mark. Close by the figure is exact; further out the joins round off like the foot of a hill. */
float mark(vec2 p) {
  float d[5] = float[](ring(p)${limbs.map(([, tip]) => `, limb(p, ${vec(tip)})`).join('')});
  float least = min(min(min(d[0], d[1]), min(d[2], d[3])), d[4]);
  float sum = 0.0;
  for (int i = 0; i < 5; i++) { float q = d[i] * d[i] + 1.0; sum += 1.0 / (q * q); }
  float k = mix(1.5, 46.0, smoothstep(${num(STROKE / 2)}, 130.0, 1.0 / sqrt(sqrt(sum))));
  sum = 0.0;
  for (int i = 0; i < 5; i++) sum += exp((least - d[i]) / k);
  return least - k * log(sum);
}

/* Where a point of the window falls on the mark, and how the ground sways on the way there. */
float field(vec2 p) {
  bool end = END(p.y);
  vec4 at = end ? uEnd : uNear;
  float sway = end ? uSway.y : uSway.x;
  if (!end) {
    vec2 far = p - eye.xy;
    far.y *= eye.z / (eye.z * cos(slew) + far.y * sin(slew));
    p = eye.xy + vec2(far.x * (1.0 - far.y * sin(slew) / eye.z), far.y);
  }
  vec2 q = p / 400.0;
  p += sway * 46.0 * vec2(
    sin(q.y * 1.7 + q.x * 0.6 + 0.12 * uTime) + 0.4 * sin(q.x * 2.9 - q.y * 1.3 + 1.7),
    sin(q.x * 1.3 - q.y * 0.8 + 0.9 - 0.10 * uTime) + 0.5 * sin(q.x * 2.3 + q.y * 2.6 + 0.08 * uTime)
  );
  return mark((p - at.xy) / at.z + vec2(131.0, at.w)) * at.z / (end ? uPitch.y : uPitch.x) + 0.5;
}
`;

const hill = /* glsl */ `
float hill(float d) {
  return ${num(TOP)} * exp(-(sqrt(d * d + 49.0) - 7.0) / ${num(FOOT)});
}
`;

const vertexShader = /* glsl */ `
${shape}
${hill}
#ifdef LAND
varying vec2 flt;
varying vec3 spot;

void main() {
  vec2 p = uEnd.xy + (position.xy - vec2(131.0, uEnd.w)) * uEnd.z;
  float d = (field(p) - 0.5) * uPitch.y / uEnd.z;
  flt = p;
  spot = spin * vec3(p - uEnd.xy, rise * uEnd.z * hill(d)) + vec3(uEnd.xy - eye.xy, 0.0);
  float w = eye.z - spot.z, a = 0.04 * eye.z, b = 40.0 * eye.z;
  gl_Position = vec4(
    (2.0 * eye.x / uSize.x - 1.0) * w + 2.0 * spot.x * eye.z / uSize.x,
    (1.0 - 2.0 * eye.y / uSize.y) * w - 2.0 * spot.y * eye.z / uSize.y,
    ((b + a) * w - 2.0 * a * b) / (b - a),
    w
  );
}
#else
flat varying vec4 vLevel[BOXES / 4];
void main() {
  for (int i = 0; i < BOXES; i++) vLevel[i / 4][i % 4] = i < uCount ? field(uBox[i].xy) : 0.0;
  gl_Position = vec4(position, 1.0);
}
#endif`;

const fragmentShader = /* glsl */ `
${shape}
${hill}
uniform float uRatio;
uniform vec3 uRooms;
uniform float uView;
uniform float uEnter;
uniform vec2 uGather;
uniform vec3 uPress;
/* The window of a project: lines fade out before its edge instead of being cut by it. */
uniform vec4 uPane;
uniform float calm;
#ifdef LAND
varying vec2 flt;
varying vec3 spot;
#else
flat varying vec4 vLevel[BOXES / 4];
#endif

const vec2 LIGHT = vec2(0.53, 0.85);

float roundBox(vec2 p, vec2 b, float r) {
  vec2 d = abs(p) - b + r;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}

/* Present beside About, absent beside the code, faint around Work and whole at the end. */
float amount(float y) {
  float about = smoothstep(uRooms.x - 0.1 * uView, uRooms.x + 0.3 * uView, y) * (1.0 - smoothstep(uRooms.y - 0.3 * uView, uRooms.y, y));
  float work = smoothstep(uRooms.z, uRooms.z + 0.35 * uView, y);
  return uEnter * about + 0.6 * work;
}

void main() {
  vec2 px = gl_FragCoord.xy / uRatio;
  px.y = uSize.y - px.y;
  float present = amount(px.y);
#ifdef LAND
  vec2 p = flt;
  float deep = eye.z / (eye.z - spot.z);
  float haze = smoothstep(0.42, 1.05, deep) * (1.0 - smoothstep(190.0, 420.0, length((p - uEnd.xy) / uEnd.z + vec2(3.0, uEnd.w - 140.0))));
  if (land >= 1.0 && haze <= 0.0) { gl_FragColor = vec4(0.0); return; }
#else
  vec2 p = px;
  /* Decided for whole pixel blocks, which share their derivatives. */
  float block = uSize.y - 2.0 * floor(gl_FragCoord.y / 2.0) / uRatio;
  if (amount(block) + amount(block - 2.0 / uRatio) <= 0.0) { gl_FragColor = vec4(0.0); return; }
#endif

  bool end = END(p.y);
  float gather = end ? uGather.y : uGather.x;
  vec2 away = px - uPress.xy;
  float h = field(p - away * uPress.z * exp(-dot(away, away) / 26000.0));

  float room = 1.0;
  for (int i = 0; i < BOXES; i++) {
    if (i >= uCount) break;
    vec2 at = px - uBox[i].xy, b = uBox[i].zw, out_ = abs(at) - b;
    float r = min(min(b.x, b.y), 90.0);
    if (max(out_.x, out_.y) > 128.0 + 1.3 * r) continue;
#ifndef LAND
    float d = roundBox(at, b + 0.3 * r + 8.0, 1.3 * r + 8.0);
    float near = clamp(1.0 - d / (120.0 + r), 0.0, 1.0);
    h = mix(h, vLevel[i / 4][i % 4], near * near * near * (1.0 - gather) * (end ? calm : 1.0));
#endif
    room *= smoothstep(8.0, min(64.0, 24.0 + b.y), roundBox(at, b + 8.0, 8.0));
  }
  if (uPane.z > 0.0) room *= smoothstep(0.0, min(56.0, 0.2 * uPane.z), roundBox(px - uPane.xy, uPane.zw, 14.0));
  vec2 slope = vec2(dFdx(h), -dFdy(h)) * uRatio;
  float g = max(length(slope), 1e-5);
  float level = floor(h + 0.5);

  float wide = 0.45 * uRatio;
  float line = 1.0 - smoothstep(max(wide - 0.8, 0.0), wide + 0.8, abs(h - level) / g * uRatio);
  line *= (1.0 - smoothstep(0.17, 0.32, g)) * step(0.5, level);

  float catches = abs(dot(slope / g, LIGHT));
  float tone = mix(0.09, 0.19, catches * catches) * (0.8 + 0.35 * sin(level * 0.33));

  /* The figure is drawn line by line from the inside, each one running once around it. */
  float inner = ${num(EDGE)} + 0.5, turn = level - 1.0;
  vec2 q = (p - (end ? uEnd : uNear).xy) / (end ? uEnd : uNear).z + vec2(131.0, (end ? uEnd : uNear).w);
  vec2 heart = h > inner ? vec2(128.0, 140.0) : ring(q) < ${num(STROKE / 2 + 1)} || length((q - ${vec(head.at)}) / vec2(${num(head.rx)}, ${num(head.ry)})) < 1.0 ? ${vec(head.at)} : ${vec(hub)};
  float around = atan(q.x - heart.x, q.y - heart.y) / 6.2832 + 0.5;
  float late = 0.055 * min(turn, 9.0), pen = smoothstep(late, late + 0.4, sqrt(gather));
  float form = h < inner ? 0.25 * (0.72 + 0.5 * catches * catches) : 0.105 * exp(-0.2 * (h - ${num(EDGE)}));
  form *= smoothstep(0.02, 0.85, g * (end ? uPitch.y : uPitch.x)) * smoothstep(around, around + 0.16, pen * 1.16);
  tone = present * tone * (1.0 - smoothstep(0.1, 0.85, gather)) + form;

  float a = min(line * tone, mix(0.21, 0.3, gather)) * room;
#ifdef LAND
  float d = (h - 0.5) * uPitch.y / uEnd.z;
  vec2 ax = dFdx(flt), ay = dFdy(flt), by = vec2(dFdx(h), dFdy(h));
  vec2 fall = vec2(by.x * ay.y - by.y * ax.y, by.y * ax.x - by.x * ay.x) / (ax.x * ay.y - ax.y * ay.x);
  fall *= uPitch.y * rise * hill(d) * d / (sqrt(d * d + 49.0) * ${num(FOOT)});
  vec3 up = spin * normalize(vec3(fall, 1.0));
  float lit = clamp(dot(up, vec3(-0.62, -0.62, 0.48)), 0.0, 1.0);
  float face = dot(up, normalize(vec3(0.0, 0.0, eye.z) - spot));
  float high = exp(-max(d, 0.0) / ${num(FOOT)});
  float fine = clamp(deep, 0.35, 1.5) * mix(0.75, 1.35, lit) * wide;
  float ink = 1.0 - smoothstep(max(fine - 0.8, 0.0), fine + 0.8, abs(h - level) / g * uRatio);
  ink *= (1.0 - smoothstep(0.24, 0.5, g)) * step(0.5, level) * min(1.0, fine / 0.5) * smoothstep(0.06, 0.26, face);
  float shade = mix(0.12, 0.62, lit * high) + 0.06 * high;
  a = mix(a, ink * shade * haze * room, land);
#endif
  gl_FragColor = vec4(vec3(0.93, 0.95, 0.98) * a, a);
}`;

const attributes: WebGLContextAttributes = {
  alpha: true, premultipliedAlpha: true, antialias: false, depth: true, stencil: false,
  powerPreference: 'low-power', failIfMajorPerformanceCaveat: true,
};

function grid() {
  const at = (i: number, wide: number) => {
    const k = (2 * i) / SIDE - 1;
    return wide * k + 720 * k ** 9;
  };
  const row = SIDE + 1;
  const spot = new Float32Array(row * row * 3);
  const list = new Uint32Array(SIDE * SIDE * 6);
  for (let y = 0, i = 0; y < row; y++) for (let x = 0; x < row; x++, i += 3) spot.set([128 + at(x, 104), 140 - at(y, 134), 0], i);
  for (let y = 0, i = 0; y < SIDE; y++) {
    for (let x = 0; x < SIDE; x++, i += 6) {
      const a = y * row + x;
      list.set([a, a + 1, a + row, a + 1, a + row + 1, a + row], i);
    }
  }
  const mesh = new BufferGeometry();
  mesh.setAttribute('position', new BufferAttribute(spot, 3));
  mesh.setIndex(new BufferAttribute(list, 1));
  return mesh;
}

export function createContours(canvas: HTMLCanvasElement, preserveDrawingBuffer: boolean) {
  const options = { ...attributes, preserveDrawingBuffer };
  const context = canvas.getContext('webgl2', options);
  if (!context) return null;
  const renderer = new WebGLRenderer({ canvas, context, ...options });
  renderer.outputColorSpace = LinearSRGBColorSpace;
  renderer.setClearColor(0, 0);

  const uniforms = {
    uBox: { value: Array.from({ length: BOXES }, () => new Vector4()) },
    uCount: { value: 0 },
    uSize: { value: new Vector2(1, 1) },
    uRatio: { value: 1 },
    uView: { value: 1 },
    uNear: { value: new Vector4() },
    uEnd: { value: new Vector4() },
    uPitch: { value: new Vector2(16, 16) },
    uSway: { value: new Vector2() },
    uGather: { value: new Vector2() },
    uSplit: { value: 0 },
    uRooms: { value: new Vector3() },
    uEnter: { value: 1 },
    uTime: { value: 0 },
    uPress: { value: new Vector3() },
    uPane: { value: new Vector4() },
    eye: { value: new Vector3(0, 0, 1) },
    spin: { value: new Matrix3() },
    rise: { value: 0 },
    land: { value: 0 },
    slew: { value: 0 },
    calm: { value: 1 },
  };
  const material = new ShaderMaterial({
    uniforms, vertexShader, fragmentShader, blending: NoBlending, depthTest: false, depthWrite: false,
  });
  const soil = new ShaderMaterial({
    uniforms, vertexShader, fragmentShader, blending: NoBlending, side: DoubleSide, defines: { LAND: 1 },
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  const hill = new Mesh(grid(), soil);
  hill.frustumCulled = false;
  const both = new Group();
  both.add(mesh, hill);
  const camera = new Camera();

  return {
    uniforms,
    resize(width: number, height: number, ratio: number) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, height, false);
      uniforms.uSize.value.set(width, height);
      uniforms.uRatio.value = ratio;
    },
    /** Lets the driver build the shader before the first line is due, so no scroll waits for it. */
    ready: async () => {
      if (context.getExtension('KHR_parallel_shader_compile')) await renderer.compileAsync(both, camera);
    },
    draw(flat: boolean) {
      mesh.visible = flat;
      hill.visible = !flat;
      renderer.render(both, camera);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      hill.geometry.dispose();
      soil.dispose();
      renderer.dispose();
      if (!context.isContextLost()) renderer.forceContextLoss();
    },
  };
}

export type Contours = NonNullable<ReturnType<typeof createContours>>;
