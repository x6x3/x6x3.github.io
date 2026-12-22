import {
  BufferAttribute, BufferGeometry, Camera, LinearSRGBColorSpace, Mesh, NoBlending, ShaderMaterial, Vector2, Vector3,
  Vector4, WebGLRenderer,
} from 'three';
import { STROKE, WAVE, type Point } from '../mark/geometry';

export const BOXES = 24;
/** Lines from the middle of a stroke to its edge once the figure has gathered; the first runs half a step off the middle. */
export const EDGE = 4;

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
  bool end = p.y > uSplit;
  vec4 at = end ? uEnd : uNear;
  float sway = end ? uSway.y : uSway.x;
  vec2 q = p / 400.0;
  p += sway * 46.0 * vec2(
    sin(q.y * 1.7 + q.x * 0.6 + 0.12 * uTime) + 0.4 * sin(q.x * 2.9 - q.y * 1.3 + 1.7),
    sin(q.x * 1.3 - q.y * 0.8 + 0.9 - 0.10 * uTime) + 0.5 * sin(q.x * 2.3 + q.y * 2.6 + 0.08 * uTime)
  );
  return mark((p - at.xy) / at.z + vec2(131.0, at.w)) * at.z / (end ? uPitch.y : uPitch.x) + 0.5;
}
`;

const vertexShader = /* glsl */ `
${shape}
flat varying vec4 vLevel[BOXES / 4];
void main() {
  for (int i = 0; i < BOXES; i++) vLevel[i / 4][i % 4] = i < uCount ? field(uBox[i].xy) : 0.0;
  gl_Position = vec4(position, 1.0);
}`;

const fragmentShader = /* glsl */ `
${shape}
uniform vec2 uSize;
uniform float uRatio;
uniform vec3 uRooms;
uniform float uView;
uniform float uEnter;
uniform vec2 uGather;
uniform vec3 uPress;
/* The window of a project: lines fade out before its edge instead of being cut by it. */
uniform vec4 uPane;
flat varying vec4 vLevel[BOXES / 4];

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
  vec2 p = gl_FragCoord.xy / uRatio;
  p.y = uSize.y - p.y;
  float present = amount(p.y);
  /* Decided for whole pixel blocks, which share their derivatives. */
  float block = uSize.y - 2.0 * floor(gl_FragCoord.y / 2.0) / uRatio;
  if (amount(block) + amount(block - 2.0 / uRatio) <= 0.0) { gl_FragColor = vec4(0.0); return; }

  float gather = p.y > uSplit ? uGather.y : uGather.x;
  vec2 away = p - uPress.xy;
  float h = field(p - away * uPress.z * exp(-dot(away, away) / 26000.0));

  float room = 1.0;
  for (int i = 0; i < BOXES; i++) {
    if (i >= uCount) break;
    vec2 at = p - uBox[i].xy, b = uBox[i].zw, out_ = abs(at) - b;
    float r = min(min(b.x, b.y), 90.0);
    if (max(out_.x, out_.y) > 128.0 + 1.3 * r) continue;
    float d = roundBox(at, b + 0.3 * r + 8.0, 1.3 * r + 8.0);
    float near = clamp(1.0 - d / (120.0 + r), 0.0, 1.0);
    h = mix(h, vLevel[i / 4][i % 4], near * near * near * (1.0 - gather));
    room *= smoothstep(8.0, min(64.0, 24.0 + b.y), roundBox(at, b + 8.0, 8.0));
  }
  if (uPane.z > 0.0) room *= smoothstep(0.0, min(56.0, 0.2 * uPane.z), roundBox(p - uPane.xy, uPane.zw, 14.0));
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
  vec2 q = (p - (p.y > uSplit ? uEnd : uNear).xy) / (p.y > uSplit ? uEnd : uNear).z + vec2(131.0, (p.y > uSplit ? uEnd : uNear).w);
  vec2 heart = h > inner ? vec2(128.0, 140.0) : ring(q) < ${num(STROKE / 2 + 1)} || length((q - ${vec(head.at)}) / vec2(${num(head.rx)}, ${num(head.ry)})) < 1.0 ? ${vec(head.at)} : ${vec(hub)};
  float around = atan(q.x - heart.x, q.y - heart.y) / 6.2832 + 0.5;
  float late = 0.055 * min(turn, 9.0), pen = smoothstep(late, late + 0.4, sqrt(gather));
  float form = h < inner ? 0.25 * (0.72 + 0.5 * catches * catches) : 0.105 * exp(-0.2 * (h - ${num(EDGE)}));
  form *= smoothstep(0.02, 0.85, g * (p.y > uSplit ? uPitch.y : uPitch.x)) * smoothstep(around, around + 0.16, pen * 1.16);
  tone = present * tone * (1.0 - smoothstep(0.1, 0.85, gather)) + form;

  float a = min(line * tone, mix(0.21, 0.3, gather)) * room;
  gl_FragColor = vec4(vec3(0.93, 0.95, 0.98) * a, a);
}`;

const attributes: WebGLContextAttributes = {
  alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false,
  powerPreference: 'low-power', failIfMajorPerformanceCaveat: true,
};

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
  };
  const material = new ShaderMaterial({
    uniforms, vertexShader, fragmentShader, blending: NoBlending, depthTest: false, depthWrite: false,
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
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
      if (context.getExtension('KHR_parallel_shader_compile')) await renderer.compileAsync(mesh, camera);
    },
    draw: () => renderer.render(mesh, camera),
    dispose() {
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      if (!context.isContextLost()) renderer.forceContextLoss();
    },
  };
}

export type Contours = NonNullable<ReturnType<typeof createContours>>;
