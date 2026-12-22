import {
  AddEquation, BackSide, CustomBlending, FrontSide, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial,
  type IUniform,
} from 'three';
import type { LayerName } from './geometry';

export type Uniforms = Record<'uView' | 'uTurn' | 'uGap' | 'uStage' | 'uLead' | 'uBand' | 'uMask', IUniform>;

const vertexShader = /* glsl */ `
centroid varying vec3 vPos;
centroid varying vec3 vNormal;
varying vec2 vUv;
void main() {
  vec4 p = modelMatrix * vec4(position, 1.0);
  vPos = p.xyz;
  vNormal = normal;
  vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * p;
}`;

const studio = /* glsl */ `
uniform vec3 uView;
uniform vec2 uTurn;
uniform float uGap;
uniform float uStage;
uniform vec3 uLead;
uniform vec2 uBand;
uniform sampler2D uMask;
centroid varying vec3 vPos;
centroid varying vec3 vNormal;
varying vec2 vUv;

const vec3 KEY = vec3(-0.50, 0.80, -0.34);

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

float roundBox(vec2 p, vec2 b, float r) {
  vec2 d = abs(p) - b + r;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}

/* The folds wash out first as the penumbra widens. */
float aperture(vec2 p, float soft) {
  float a = atan(p.y, p.x);
  return 0.2123 + 0.0215 * sin(2.0 * a) * exp(-soft * 5.0) + 0.0703 * sin(3.0 * a) * exp(-soft * 9.0)
    + 0.024 * cos(6.0 * a) * exp(-soft * 26.0) - length(p);
}

/* World to lamp space. The lamps stay put while the plates turn. */
vec3 lamp(vec3 v) { return vec3(uTurn.x * v.x - uTurn.y * v.z, v.y, uTurn.y * v.x + uTurn.x * v.z); }
vec3 unlamp(vec3 v) { return vec3(uTurn.x * v.x + uTurn.y * v.z, v.y, -uTurn.y * v.x + uTurn.x * v.z); }

float panel(vec2 q, vec2 b, float blur) {
  float d = roundBox(q, b, min(b.x, b.y) * 0.4);
  return (1.0 - smoothstep(-blur, blur, d)) * (min(b.x, b.y) / (min(b.x, b.y) + blur * 0.6));
}

float room(vec3 p, vec3 r, float rough) {
  p = lamp(p);
  r = lamp(r);
  float light = mix(0.010, 0.050, smoothstep(-0.5, 0.9, r.y));
  if (r.y > 0.05) {
    float t = (4.2 - p.y) / r.y;
    vec2 q = p.xz + r.xz * t - vec2(-1.5, -3.6);
    q = mat2(0.906, 0.423, -0.423, 0.906) * q;
    float hot = exp(-dot(q, q) * 0.055);
    light += 1.15 * hot * panel(q, vec2(4.6, 2.7), 0.06 + rough * t * 0.62);
  }
  light += 0.74 * (1.0 - 0.14 * p.x) * smoothstep(0.02, 0.85, -r.x) * smoothstep(-1.0, -0.2, r.y);
  light += 0.065 * (1.0 + 0.20 * p.z) * smoothstep(0.10, 0.90, r.x);
  if (r.z < -0.05) {
    float t = (-5.0 - p.z) / r.z;
    vec2 q = p.xy + r.xy * t - vec2(0.4, 2.05);
    light += 1.7 * panel(q, vec2(3.6, 0.07), 0.03 + rough * t * 0.16);
  }
  return light;
}

/* Coverage of the plate \`rise\` above a point, looking along \`dir\`. */
float cover(vec3 p, vec3 dir, float rise, float soft, bool pierced) {
  vec2 q = p.xz + dir.xz / max(dir.y, 0.12) * rise;
  float c = 1.0 - smoothstep(-soft, soft, roundBox(q, vec2(1.0), 0.23));
  if (pierced) c *= 1.0 - smoothstep(-soft, soft, aperture(q, soft));
  return c;
}

/* Overhead tube that only the chamfers can see. */
float rim(vec3 refl) { return smoothstep(0.50, 0.97, refl.y); }

/* Far chamfers are slivers thinner than a pixel, so they fade into the face beside them. */
float turned(vec3 n) { return n.y < 0.05 ? 1.0 : smoothstep(0.40, 0.80, dot(n, uView)); }

float develop(float v) {
  v = 1.0 - exp(-v * 1.55);
  v = v < 0.0031308 ? v * 12.92 : 1.055 * pow(v, 1.0 / 2.4) - 0.055;
  return v + (hash(gl_FragCoord.xy) - 0.5) / 255.0;
}

float stage(float at) { return 1.0 - smoothstep(0.10, 0.26, abs(uStage - at)); }
vec3 tint(float v) { return v * mix(vec3(0.965, 0.985, 1.03), vec3(1.0), smoothstep(0.1, 0.8, v)); }
`;

const graphite = /* glsl */ `
float dial(vec2 p) {
  float r = length(p);
  float px = fwidth(r) + 0.0004;
  float turn = atan(p.y, p.x) / 6.2831853;
  float major = 1.0 - step(0.5, abs(fract(turn * 12.0 + 0.5) - 0.5) * 6.0);
  float arc = abs(fract(turn * 72.0 + 0.5) - 0.5) / 72.0 * 6.2831853 * r;
  float tick = 1.0 - smoothstep(0.0025, 0.0025 + px, arc);
  tick *= smoothstep(-px, px, r - mix(0.800, 0.770, major)) * smoothstep(-px, px, 0.835 - r);
  float ring = 1.0 - smoothstep(0.0022, 0.0022 + px, abs(r - 0.862));
  return max(tick, ring);
}

void main() {
  vec3 n = normalize(vNormal);
  vec3 key = normalize(unlamp(KEY));
  float up = step(0.99, n.y);
  float rise = uGap - 0.0325;
#ifdef EDGE
  float f0 = 0.40, rough = 0.27;
  float grain = noise(vec2(atan(vPos.z, vPos.x) * 60.0, vPos.y * 900.0));
  float body = 0.05;
#else
  float f0 = 0.075, rough = 0.47;
  float grain = noise(vPos.xz * vec2(9.0, 420.0));
  float body = 0.022;
#endif
  vec3 refl = reflect(-uView, n);
  float spec = room(vPos, refl, rough);
  float wide = room(vPos, normalize(n + vec3(0.0, 0.35, 0.0)), 1.0);
  float shade = 1.0, hide = 0.0, near = 0.0;
  if (n.y > 0.2) {
    float mid = cover(vPos, key, rise, 0.015 + rise * 0.10, true);
    float cap = cover(vPos, key, rise + uGap, 0.03 + rise * 0.4, false);
    shade = (1.0 - 0.92 * mid) * (1.0 - 0.22 * cap);
    hide = cover(vPos, refl, rise, 0.02 + rise * rough * 1.3, true);
    near = cover(vPos, vec3(0, 1, 0), rise, 0.10 + rise * 0.9, true) / (1.0 + rise * 1.8);
  }
  float sun = max(dot(n, key), 0.0) * shade;
  float v = f0 * (spec * (1.0 - 0.94 * hide) + 0.35 * wide * (1.0 - 0.85 * near)) + body * sun * 2.0;
  v *= 0.93 + 0.14 * grain;
#ifdef EDGE
  v = mix(0.10 * v, v + 0.42 * rim(refl) * step(0.05, n.y), turned(n));
#else
  v += dial(vPos.xz) * (0.05 + 0.30 * sun + 0.12 * spec * (1.0 - hide));
#endif
  v *= (1.0 + 0.16 * stage(0.14) - 0.05 * stage(0.86)) * uLead.x;
  gl_FragColor = vec4(tint(develop(v)), 1.0);
}`;

const engraving = /* glsl */ `
void main() {
  vec3 n = normalize(vNormal);
  vec3 key = normalize(unlamp(KEY));
  float rise = uGap - 0.0325;
  float line = 0.0, relief = 0.0;
#ifdef EDGE
  float f0 = 0.82, rough = 0.27;
#else
  float f0 = 0.038, rough = 0.32;
  /* Lines closer than two pixels blur into a tone before they can beat. */
  float dense = max(length(dFdx(vUv)), length(dFdy(vUv))) * 1024.0;
  float soften = 0.8 * smoothstep(4.5, 7.0, dense);
  if (n.y > 0.5) {
    line = texture2D(uMask, vUv, soften).r;
    relief = line - texture2D(uMask, vUv + key.xz * 0.0016, soften).r;
  }
#endif
  vec3 refl = reflect(-uView, n);
  float spec = room(vPos, refl, rough);
  float wide = room(vPos, normalize(n + vec3(0.0, 0.35, 0.0)), 1.0);
  float shade = 1.0, hide = 0.0;
  if (n.y > 0.2) {
    shade = 1.0 - 0.30 * cover(vPos, key, rise, 0.02 + rise * 0.24, false);
    hide = cover(vPos, refl, rise, 0.02 + rise * rough, false);
  }
  float sun = max(dot(n, key), 0.0) * shade;
  float v = f0 * (spec * (1.0 - 0.35 * hide) + 0.35 * wide) + 0.012 * sun;
  v -= 0.03 * max(-relief, 0.0);
#ifdef EDGE
  v = mix(0.05 * v, v + 0.85 * rim(refl) * step(0.05, n.y), turned(n));
#endif
  float lead = (1.0 + 0.16 * stage(0.86)) * uLead.z;
  float cut = (1.15 * spec + 0.65 * wide + 1.2 * sun) * (1.0 + 0.5 * relief) * lead;
  v = max(v * lead, 0.0);
  /* Thin lines cover part of a pixel, so some of the mix belongs after the tone curve. */
  float plate = develop(v);
  float c = mix(develop(mix(v, cut, line)), mix(plate, develop(cut), line), 0.42);
  float along = 0.5 + 0.5 * cos(atan(vPos.z, vPos.x) - uBand.x);
  c = mix(plate, c, 1.0 + uBand.y * (0.95 * pow(along, 6.0) - 0.5));
  gl_FragColor = vec4(tint(c), 1.0);
}`;

const glass = /* glsl */ `
void main() {
  vec3 n = normalize(vNormal);
#ifdef INNER
  n = -n;
#endif
  float facing = max(dot(n, uView), 0.25);
  float fresnel = 0.036 + 0.964 * pow(1.0 - facing, 5.0);
  vec3 refl = reflect(-uView, n);
  float spec = room(vPos, refl, 0.05) * fresnel;
  float v, a;
#ifdef EDGE
  float h = clamp(vPos.y - uGap, -0.0325, 0.0325) / 0.0325;
  float wide = room(vPos, normalize(n + vec3(0.0, 0.3, 0.0)), 1.0);
#ifdef INNER
  a = 0.35;
  v = 0.05 * wide + 0.004;
#else
  float seen = turned(n);
  a = mix(0.17, 0.72, seen);
  v = 0.012 + 0.17 * wide + 0.05 * h * h + spec * 2.0 + 0.55 * rim(refl) * step(0.05, n.y);
  v *= mix(0.06, 1.0, seen);
#endif
#else
  vec3 p = lamp(vPos);
  float run = p.x + 0.5 * (p.z - (4.2 - p.y) * length(refl.xz) / refl.y + 6.2);
  float sheet = smoothstep(-0.025, 0.025, -0.42 - run) * exp((run + 0.42) * 1.1);
  a = 0.17;
  v = 0.0015 + spec * 0.09 + sheet * fresnel * 0.62;
#endif
  v *= (1.0 + 0.16 * stage(0.5)) * uLead.y;
  float c = develop(v);
  gl_FragColor = vec4(tint(c), clamp(a + c * 0.6, 0.0, 1.0));
}`;

const sources: Record<LayerName, string> = { graphite, engraving, glass };

export function plateMaterial(layer: LayerName, uniforms: Uniforms, defines: Record<string, string> = {}) {
  const clear = layer === 'glass';
  return new ShaderMaterial({
    uniforms,
    defines,
    vertexShader,
    fragmentShader: studio + sources[layer],
    side: 'INNER' in defines ? BackSide : FrontSide,
    transparent: clear,
    depthWrite: !clear,
    premultipliedAlpha: true,
    ...(clear && {
      blending: CustomBlending,
      blendEquation: AddEquation,
      blendSrc: OneFactor,
      blendDst: OneMinusSrcAlphaFactor,
    }),
  });
}
