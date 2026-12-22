import {
  BufferAttribute, BufferGeometry, Camera, LinearSRGBColorSpace, Mesh, NoBlending, ShaderMaterial, Vector2, Vector3,
  Vector4, WebGLRenderer,
} from 'three';

export const BOXES = 24;

const shape = /* glsl */ `
#define BOXES ${BOXES}
uniform vec4 uBox[BOXES];
uniform int uCount;
uniform vec2 uSize;
uniform vec3 uHero;
uniform vec4 uClose;
uniform float uTurns;
uniform vec3 uMarks;
uniform vec3 uBand;
uniform float uFocus;
uniform float uSpread;
uniform float uShift;
uniform vec2 uEdges;
uniform float uTime;

/* x: strata, y: parted layers, z: closing form. The hero rings are what remains. */
vec3 chapters(float y) {
  float at = mix(uFocus, y, uSpread);
  return smoothstep(uMarks - uBand, uMarks + uBand, vec3(at));
}

/* The engraving's outline: three folds and six ripples that turn and flatten with distance. */
float ring(vec2 q, float turn, float ripple) {
  float r = length(q) + 1e-4;
  vec2 c = q / r;
  vec2 c2 = vec2(c.x * c.x - c.y * c.y, 2.0 * c.x * c.y);
  vec2 c3 = vec2(c2.x * c.x - c2.y * c.y, c2.x * c.y + c2.y * c.x);
  vec2 c6 = vec2(c3.x * c3.x - c3.y * c3.y, 2.0 * c3.x * c3.y);
  float a = turn * r + 0.20 * uTime;
  float b = 0.8 - 1.6 * turn * r - 0.14 * uTime;
  float fold = 0.19 * (c3.y * cos(a) + c3.x * sin(a)) + ripple * (c6.x * cos(b) - c6.y * sin(b));
  return r * (1.0 + fold * 1.5 / (0.6 + r));
}

vec2 plane(vec2 p, vec3 at) { return (p - at.xy) / (at.z * vec2(1.0, 0.61)); }

float strata(vec2 p, float part) {
  float y = p.y + uShift;
  vec2 past = smoothstep(uEdges - 50.0, uEdges + 50.0, p.yy);
  float x = (p.x - part * 210.0 * (past.x + past.y - 1.0)) / 400.0;
  y /= 400.0;
  float w = 0.115 * sin(x * 0.95 + y * 0.5 + 0.9 + 0.10 * uTime);
  w += 0.075 * sin(y * 4.4 + x * 0.55 - 0.12 * uTime);
  w += 0.030 * sin(x * 2.3 - y * 2.6 + 1.7);
  return (y + w) * 26.0;
}

float field(vec2 p) {
  vec3 w = chapters(p.y);
  float h = 0.0;
  if (w.x < 1.0) h += (1.0 - w.x) * 21.0 * log(ring(plane(p, uHero), 1.5, 0.055));
  if (w.x > 0.0) h += w.x * strata(p, w.y * (1.0 - w.z));
  if (w.z > 0.0) h = mix(h, uClose.w + uTurns * ring(plane(p, uClose.xyz), 3.2, 0.03), w.z);
  return h;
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
uniform float uRatio;
uniform vec3 uPress;
uniform float uReveal;
uniform vec2 uParts;
flat varying vec4 vLevel[BOXES / 4];

const vec2 LIGHT = vec2(0.53, 0.85);

float roundBox(vec2 p, vec2 b, float r) {
  vec2 d = abs(p) - b + r;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}

void main() {
  vec2 p = gl_FragCoord.xy / uRatio;
  p.y = uSize.y - p.y;
  vec3 w = chapters(p.y);

  vec2 away = p - uPress.xy;
  float h = field(p - away * uPress.z * exp(-dot(away, away) / 26000.0));

  float room = 1.0;
  for (int i = 0; i < BOXES; i++) {
    if (i >= uCount) break;
    vec2 at = p - uBox[i].xy, b = uBox[i].zw;
    float r = min(min(b.x, b.y), 90.0);
    float d = roundBox(at, b + 0.3 * r + 8.0, 1.3 * r + 8.0);
    float near = clamp(1.0 - d / (120.0 + r), 0.0, 1.0);
    h = mix(h, vLevel[i / 4][i % 4], near * near * near);
    room *= smoothstep(8.0, min(64.0, 24.0 + b.y), roundBox(at, b + 8.0, 8.0));
  }
  vec2 slope = vec2(dFdx(h), -dFdy(h)) * uRatio;
  float g = max(length(slope), 1e-5);
  float level = floor(h + 0.5);

  float wide = 0.45 * uRatio;
  float line = 1.0 - smoothstep(max(wide - 0.8, 0.0), wide + 0.8, abs(h - level) / g * uRatio);
  line *= 1.0 - smoothstep(0.17, 0.32, g);

  float catches = abs(dot(slope / g, LIGHT));
  float tone = mix(mix(0.07, 0.10, w.z), mix(0.18, 0.165, w.x), catches * catches) * (0.8 + 0.35 * sin(level * 0.33));

  float part = w.y * (1.0 - w.z);
  if (part > 0.0) {
    vec2 from = level - uParts;
    vec2 open = smoothstep(4.0, 5.0, abs(from));
    float depth = from.y > 0.0 ? from.y : from.x > 0.0 ? from.x : 100.0;
    tone *= mix(1.0, open.x * open.y * (0.65 + 1.1 * exp(-0.3 * (depth - 4.0))), part);
  }

  float r = length(plane(p, uHero));
  tone *= mix(smoothstep(0.90, 1.3, r) * mix(1.35, 0.5, smoothstep(1.2, 3.4, r)), 1.0, w.x);
  r = (h - uClose.w) / uTurns;
  float form = 1.35 * smoothstep(0.27, 0.29, r) * (1.0 - smoothstep(0.98, 1.0, r));
  tone *= mix(1.0 - smoothstep(0.0, 0.3, w.z), form, smoothstep(0.5, 1.0, w.z));

  float arrive = 1.0;
  if (uReveal < 1.0) {
    float reach = distance(p, clamp(uHero.xy, vec2(0.0), uSize)) / length(uSize);
    arrive = 1.0 - smoothstep(uReveal * 1.6 - 0.6, uReveal * 1.6, reach);
  }

  float a = min(line * tone, 0.21) * room * arrive;
  gl_FragColor = vec4(vec3(0.93, 0.95, 0.98) * a, a);
}`;

const attributes: WebGLContextAttributes = {
  alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false,
  powerPreference: 'low-power', failIfMajorPerformanceCaveat: true,
};

export function createContours(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('webgl2', attributes);
  if (!context) return null;
  const renderer = new WebGLRenderer({ canvas, context, ...attributes });
  renderer.outputColorSpace = LinearSRGBColorSpace;
  renderer.setClearColor(0, 0);

  const uniforms = {
    uBox: { value: Array.from({ length: BOXES }, () => new Vector4()) },
    uCount: { value: 0 },
    uSize: { value: new Vector2(1, 1) },
    uRatio: { value: 1 },
    uHero: { value: new Vector3() },
    uClose: { value: new Vector4() },
    uTurns: { value: 1 },
    uMarks: { value: new Vector3() },
    uBand: { value: new Vector3() },
    uFocus: { value: 0 },
    uSpread: { value: 1 },
    uShift: { value: 0 },
    uTime: { value: 0 },
    uEdges: { value: new Vector2() },
    uParts: { value: new Vector2() },
    uPress: { value: new Vector3() },
    uReveal: { value: 1 },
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
