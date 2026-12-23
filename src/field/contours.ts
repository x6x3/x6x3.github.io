import {
  BufferAttribute, BufferGeometry, Camera, DoubleSide, Group, LinearSRGBColorSpace, Matrix3, Mesh, NoBlending, ShaderMaterial, Vector2, Vector3,
  Vector4, WebGLRenderer, WebGLRenderTarget,
} from 'three';
import { STRK, WAVE, type Pnt } from '../mark/geometry';

export const BOXS = 24;
export const EDGE = 4;
export const SEGS = 48;
const CELL = 8;
const RIM = 3;

const TOP = 50;
const FOOT = 24;
const SIDE = 230;

const num = (v: number) => v.toFixed(3);
const vec = ([x, y]: Pnt) => `vec2(${num(x)}, ${num(y)})`;
const { head, hub, limb } = WAVE;

const shp = `
#define BOXS ${BOXS}
#define SEGS ${SEGS}
uniform vec4 uBox[BOXS];
uniform int uCnt;

uniform vec4 uNr;
uniform vec4 uEnd;
uniform vec2 uPtc;
uniform vec2 uSwy;
uniform float uSpl;
uniform float uTm;
uniform vec2 uSz;
uniform vec3 eye;
uniform mat3 spin;
uniform float rise;
uniform float land;
uniform float slew;
uniform int uNum;
uniform vec4 uMid;

#ifdef LAND
#define END(y) true
#else
#define END(y) ((y) > uSpl)
#endif

float limb(vec2 p, vec2 tip) {
  vec2 a = p - ${vec(hub)}, b = tip - ${vec(hub)};
  return length(a - b * clamp(dot(a, b) / dot(b, b), 0.0, 1.0));
}

float ring(vec2 p) {
  const vec2 r = vec2(${num(head.rx)}, ${num(head.ry)});
  p -= ${vec(head.at)};
  float k = length(p / r);
  float d = k * abs(k - 1.0) / max(length(p / (r * r)), 1e-4);
  float oval = r.x * (1.0 - k);
  return k < 1.0 ? mix(d, oval, smoothstep(4.0, 15.0, oval)) : d;
}

float mark(vec2 p) {
  float d[5] = float[](ring(p)${limb.map(([, tip]) => `, limb(p, ${vec(tip)})`).join('')});
  float lst = min(min(min(d[0], d[1]), min(d[2], d[3])), d[4]);
  float sum = 0.0;
  for (int i = 0; i < 5; i++) { float q = d[i] * d[i] + 1.0; sum += 1.0 / (q * q); }
  float k = mix(1.5, 46.0, smoothstep(${num(STRK / 2)}, 130.0, 1.0 / sqrt(sqrt(sum))));
  sum = 0.0;
  for (int i = 0; i < 5; i++) sum += exp((lst - d[i]) / k);
  return lst - k * log(sum);
}

float fld(vec2 p) {
  bool end = END(p.y);
  vec4 at = end ? uEnd : uNr;
  float sway = end ? uSwy.y : uSwy.x;
  if (!end) {
    vec2 far = p - eye.xy;
    far.y *= eye.z / (eye.z * cos(slew) + far.y * sin(slew));
    p = eye.xy + vec2(far.x * (1.0 - far.y * sin(slew) / eye.z), far.y);
  }
  vec2 q = p / 400.0;
  p += sway * 46.0 * vec2(
    sin(q.y * 1.7 + q.x * 0.6 + 0.12 * uTm) + 0.4 * sin(q.x * 2.9 - q.y * 1.3 + 1.7),
    sin(q.x * 1.3 - q.y * 0.8 + 0.9 - 0.10 * uTm) + 0.5 * sin(q.x * 2.3 + q.y * 2.6 + 0.08 * uTm)
  );
  return mark((p - at.xy) / at.z + vec2(131.0, at.w)) * at.z / (end ? uPtc.y : uPtc.x) + 0.5;
}
`;

const hill = `
float hill(float d) {
  return ${num(TOP)} * exp(-(sqrt(d * d + 49.0) - 7.0) / ${num(FOOT)});
}
`;

const vert = `
${shp}
${hill}
#ifdef LAND
varying vec2 flt;
varying vec3 spot;

void main() {
  vec2 p = uEnd.xy + (position.xy - vec2(131.0, uEnd.w)) * uEnd.z;
  float d = (fld(p) - 0.5) * uPtc.y / uEnd.z;
  flt = p;
  spot = spin * vec3(p - uEnd.xy, rise * uEnd.z * hill(d)) + vec3(uEnd.xy - eye.xy, 0.0);
  float w = eye.z - spot.z, a = 0.04 * eye.z, b = 40.0 * eye.z;
  gl_Position = vec4(
    (2.0 * eye.x / uSz.x - 1.0) * w + 2.0 * spot.x * eye.z / uSz.x,
    (1.0 - 2.0 * eye.y / uSz.y) * w - 2.0 * spot.y * eye.z / uSz.y,
    ((b + a) * w - 2.0 * a * b) / (b - a),
    w
  );
}
#else
flat varying vec4 vlv[BOXS / 4];
flat varying float core;
void main() {
  core = uNum > 0 ? fld(uMid.xy) : 0.0;
  for (int i = 0; i < BOXS; i++) vlv[i / 4][i % 4] = i < uCnt ? fld(uBox[i].xy) : 0.0;
  gl_Position = vec4(position, 1.0);
}
#endif`;

const frag = `
${shp}
${hill}
uniform float uRt;
uniform vec3 uRms;
uniform float uVw;
uniform float uEnt;
uniform vec2 uGth;
uniform vec3 uPrs;

uniform float calm;
uniform sampler2D uMap;
uniform vec2 uGrd;
uniform vec4 uSeg[SEGS];
uniform float uWt[SEGS];
#ifdef LAND
varying vec2 flt;
varying vec3 spot;
#else
flat varying vec4 vlv[BOXS / 4];
flat varying float core;

float tap(vec2 at) {
  return dot(texture2D(uMap, at / uGrd).rg, vec2(1024.0, 4.0));
}

float rim(vec2 p) {
  p = vec2(p.x, uSz.y - p.y) / ${num(CELL)} + ${num(RIM - 0.5)};
  vec2 f = fract(p), i = p - f + 0.5;
  vec2 a = f * f, b = a * f;
  vec2 w0 = (1.0 - 3.0 * f + 3.0 * a - b) / 6.0, w1 = (4.0 - 6.0 * a + 3.0 * b) / 6.0, w3 = b / 6.0;
  vec2 w2 = 1.0 - w0 - w1 - w3;
  vec2 g0 = w0 + w1, g1 = w2 + w3;
  vec2 lo = i - 1.0 + w1 / g0, hi = i + 1.0 + w3 / g1;
  return mix(
    mix(tap(hi), tap(vec2(lo.x, hi.y)), g0.x),
    mix(tap(vec2(hi.x, lo.y)), tap(lo), g0.x), g0.y);
}
#endif

const vec2 LIT = vec2(0.53, 0.85);

float rnbx(vec2 p, vec2 b, float r) {
  vec2 d = abs(p) - b + r;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}

float amt(float y) {
  float abt = smoothstep(uRms.x - 0.1 * uVw, uRms.x + 0.3 * uVw, y) * (1.0 - smoothstep(uRms.y - 0.3 * uVw, uRms.y, y));
  float work = smoothstep(uRms.z, uRms.z + 0.35 * uVw, y);
  return uEnt * abt + 0.6 * work;
}

void main() {
  vec2 px = gl_FragCoord.xy / uRt;
  px.y = uSz.y - px.y;
  float prsn = amt(px.y);
#ifdef LAND
  vec2 p = flt;
  float deep = eye.z / (eye.z - spot.z);
  float haze = smoothstep(0.42, 1.05, deep) * (1.0 - smoothstep(190.0, 420.0, length((p - uEnd.xy) / uEnd.z + vec2(3.0, uEnd.w - 140.0))));
  if (land >= 1.0 && haze <= 0.0) { gl_FragColor = vec4(0.0); return; }
#else
  vec2 p = px;

  float blk = uSz.y - 2.0 * floor(gl_FragCoord.y / 2.0) / uRt;
  if (amt(blk) + amt(blk - 2.0 / uRt) <= 0.0) { gl_FragColor = vec4(0.0); return; }
#endif

  bool end = END(p.y);
  float gthr = end ? uGth.y : uGth.x;
  vec2 away = px - uPrs.xy;
  float h = fld(p - away * uPrs.z * exp(-dot(away, away) / 26000.0));

  float room = 1.0;
  for (int i = 0; i < BOXS; i++) {
    if (i >= uCnt) break;
    vec2 at = px - uBox[i].xy, b = uBox[i].zw, out_ = abs(at) - b;
    float r = min(min(b.x, b.y), 90.0);
    if (max(out_.x, out_.y) > 128.0 + 1.3 * r) continue;
#ifndef LAND
    float d = rnbx(at, b + 0.3 * r + 8.0, 1.3 * r + 8.0);
    float near = clamp(1.0 - d / (120.0 + r), 0.0, 1.0);
    h = mix(h, vlv[i / 4][i % 4], near * near * near * (1.0 - gthr) * (end ? calm : 1.0));
#endif
    room *= smoothstep(8.0, min(64.0, 24.0 + b.y), rnbx(at, b + 8.0, 8.0));
  }
#ifndef LAND
  if (uNum > 0) {
    float d = rim(px), far = uMid.z;
    float hug = 1.0 - smoothstep(0.2 * far, far, d);
    vec2 q = (px - uMid.xy) / far;
    d += far * 0.06 * smoothstep(0.04, 0.5, d / far) * (sin(q.x * 3.1 + q.y * 1.3 + 0.8) + sin(q.y * 4.3 - q.x * 1.9) + 0.7 * sin(q.x * 6.1 + q.y * 2.7 + 2.0));
    h = mix(h, core + d / uPtc.y, hug * calm);
    float dark = rim(px - vec2(0.08, 0.12) * far);
    float deep = 1e4, seen = uWt[uNum - 1];
    for (int i = uNum - 4; i < uNum; i++) {
      vec2 e = uSeg[i].zw - uSeg[i].xy, a = px - uSeg[i].xy;
      deep = min(deep, (e.x * a.y - e.y * a.x) / length(e));
    }
    room *= 1.0 - smoothstep(-2.0, 26.0, deep) * smoothstep(0.0, 0.02, seen);
    room *= smoothstep(-0.02, 0.15, d / far) * mix(1.0, smoothstep(0.0, 0.3, dark / far), 0.8);
  }
#endif
  vec2 slp = vec2(dFdx(h), -dFdy(h)) * uRt;
  float g = max(length(slp), 1e-5);
  float lvl = floor(h + 0.5);

  float wide = 0.45 * uRt;
  float line = 1.0 - smoothstep(max(wide - 0.8, 0.0), wide + 0.8, abs(h - lvl) / g * uRt);
  line *= (1.0 - smoothstep(0.17, 0.32, g)) * step(0.5, lvl);

  float ctch = abs(dot(slp / g, LIT));
  float tone = mix(0.09, 0.19, ctch * ctch) * (0.8 + 0.35 * sin(lvl * 0.33));

  float inn = ${num(EDGE)} + 0.5, turn = lvl - 1.0;
  vec2 q = (p - (end ? uEnd : uNr).xy) / (end ? uEnd : uNr).z + vec2(131.0, (end ? uEnd : uNr).w);
  vec2 hrt = h > inn ? vec2(128.0, 140.0) : ring(q) < ${num(STRK / 2 + 1)} || length((q - ${vec(head.at)}) / vec2(${num(head.rx)}, ${num(head.ry)})) < 1.0 ? ${vec(head.at)} : ${vec(hub)};
  float arnd = atan(q.x - hrt.x, q.y - hrt.y) / 6.2832 + 0.5;
  float late = 0.055 * min(turn, 9.0), pen = smoothstep(late, late + 0.4, sqrt(gthr));
  float form = h < inn ? 0.25 * (0.72 + 0.5 * ctch * ctch) : 0.105 * exp(-0.2 * (h - ${num(EDGE)}));
  form *= smoothstep(0.02, 0.85, g * (end ? uPtc.y : uPtc.x)) * smoothstep(arnd, arnd + 0.16, pen * 1.16);
  tone = prsn * tone * (1.0 - smoothstep(0.1, 0.85, gthr)) + form;

  float a = min(line * tone, mix(0.21, 0.3, gthr)) * room;
#ifdef LAND
  float d = (h - 0.5) * uPtc.y / uEnd.z;
  vec2 ax = dFdx(flt), ay = dFdy(flt), by = vec2(dFdx(h), dFdy(h));
  vec2 fall = vec2(by.x * ay.y - by.y * ax.y, by.y * ax.x - by.x * ay.x) / (ax.x * ay.y - ax.y * ay.x);
  fall *= uPtc.y * rise * hill(d) * d / (sqrt(d * d + 49.0) * ${num(FOOT)});
  vec3 up = spin * normalize(vec3(fall, 1.0));
  float lit = clamp(dot(up, vec3(-0.62, -0.62, 0.48)), 0.0, 1.0);
  float face = dot(up, normalize(vec3(0.0, 0.0, eye.z) - spot));
  float high = exp(-max(d, 0.0) / ${num(FOOT)});
  float fine = clamp(deep, 0.35, 1.5) * mix(0.75, 1.35, lit) * wide;
  float ink = 1.0 - smoothstep(max(fine - 0.8, 0.0), fine + 0.8, abs(h - lvl) / g * uRt);
  ink *= (1.0 - smoothstep(0.24, 0.5, g)) * step(0.5, lvl) * min(1.0, fine / 0.5) * smoothstep(0.06, 0.26, face);
  float shd = mix(0.12, 0.62, lit * high) + 0.06 * high;
  a = mix(a, ink * shd * haze * room, land);
#endif
  gl_FragColor = vec4(vec3(0.93, 0.95, 0.98) * a, a);
}`;

const dist = `
uniform vec4 uSeg[${SEGS}];
uniform float uWt[${SEGS}];
uniform int uNum;
uniform vec2 uSz;

void main() {
  vec2 p = (gl_FragCoord.xy - ${num(RIM)}) * ${num(CELL)};
  p.y = uSz.y - p.y;
  float sum = 0.0;
  for (int i = 0; i < ${SEGS}; i++) {
    if (i >= uNum) break;
    vec2 u = p - uSeg[i].xy, v = p - uSeg[i].zw;
    float a = length(u), b = length(v);
    sum += uWt[i] * distance(u, v) * (a + b) / max(a * b * (a * b + dot(u, v)), 1e-3);
  }
  float d = clamp(sqrt(2.0 / max(sum, 1e-9)) / 1024.0, 0.0, 0.9999) * 255.0;
  gl_FragColor = vec4(floor(d) / 255.0, fract(d), 0.0, 1.0);
}`;

const atts: WebGLContextAttributes = {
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

export function cont(cnv: HTMLCanvasElement, prbf: boolean) {
  const opts = { ...atts, preserveDrawingBuffer: prbf };
  const ctx = cnv.getContext('webgl2', opts);
  if (!ctx) return null;
  const rndr = new WebGLRenderer({ canvas: cnv, context: ctx, ...opts });
  rndr.outputColorSpace = LinearSRGBColorSpace;
  rndr.setClearColor(0, 0);

  const map = new WebGLRenderTarget(1, 1, { depthBuffer: false });
  const unis = {
    uBox: { value: Array.from({ length: BOXS }, () => new Vector4()) },
    uCnt: { value: 0 },
    uSz: { value: new Vector2(1, 1) },
    uRt: { value: 1 },
    uVw: { value: 1 },
    uNr: { value: new Vector4() },
    uEnd: { value: new Vector4() },
    uPtc: { value: new Vector2(16, 16) },
    uSwy: { value: new Vector2() },
    uGth: { value: new Vector2() },
    uSpl: { value: 0 },
    uRms: { value: new Vector3() },
    uEnt: { value: 1 },
    uTm: { value: 0 },
    uPrs: { value: new Vector3() },
    uSeg: { value: Array.from({ length: SEGS }, () => new Vector4()) },
    uWt: { value: new Array<number>(SEGS).fill(0) },
    uNum: { value: 0 },
    uMid: { value: new Vector4() },
    uGrd: { value: new Vector2(1, 1) },
    uMap: { value: map.texture },
    eye: { value: new Vector3(0, 0, 1) },
    spin: { value: new Matrix3() },
    rise: { value: 0 },
    land: { value: 0 },
    slew: { value: 0 },
    calm: { value: 1 },
  };
  const mat = new ShaderMaterial({
    uniforms: unis, vertexShader: vert, fragmentShader: frag, blending: NoBlending, depthTest: false, depthWrite: false,
  });
  const soil = new ShaderMaterial({
    uniforms: unis, vertexShader: vert, fragmentShader: frag, blending: NoBlending, side: DoubleSide, defines: { LAND: 1 },
  });
  const dst = new ShaderMaterial({
    uniforms: unis, vertexShader: 'void main() { gl_Position = vec4(position, 1.0); }', fragmentShader: dist, blending: NoBlending, depthTest: false, depthWrite: false,
  });
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const mesh = new Mesh(geo, mat);
  mesh.frustumCulled = false;
  const hill = new Mesh(grid(), soil);
  hill.frustumCulled = false;
  const both = new Group();
  both.add(mesh, hill);
  const cam = new Camera();
  const form = new Mesh(geo, dst);
  form.frustumCulled = false;

  return {
    unis,
    fit(w: number, h: number, rat: number) {
      rndr.setPixelRatio(rat);
      rndr.setSize(w, h, false);
      unis.uSz.value.set(w, h);
      unis.uRt.value = rat;
      unis.uGrd.value.set(Math.ceil(w / CELL) + 2 * RIM, Math.ceil(h / CELL) + 2 * RIM);
      map.setSize(unis.uGrd.value.x, unis.uGrd.value.y);
    },
    rdy: async () => {
      if (ctx.getExtension('KHR_parallel_shader_compile')) {
        await Promise.all([rndr.compileAsync(both, cam), rndr.compileAsync(form, cam)]);
      }
    },
    draw(flat: boolean) {
      mesh.visible = flat;
      hill.visible = !flat;
      if (flat && unis.uNum.value) {
        rndr.setRenderTarget(map);
        rndr.render(form, cam);
        rndr.setRenderTarget(null);
      }
      rndr.render(both, cam);
    },
    dsps() {
      geo.dispose();
      mat.dispose();
      hill.geometry.dispose();
      soil.dispose();
      dst.dispose();
      map.dispose();
      rndr.dispose();
      if (!ctx.isContextLost()) rndr.forceContextLoss();
    },
  };
}

export type Cont = NonNullable<ReturnType<typeof cont>>;
