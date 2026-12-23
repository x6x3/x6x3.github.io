export const vert = `#version 300 es
in vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

export const frag = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D dist, back;
uniform vec3 eye, size, veil;
uniform mat3 ray, turn;
uniform vec4 rect, form, tone, pane, fade;
uniform int kind;
out vec4 col;

const vec3 PAGE = vec3(0.0353, 0.0392, 0.0431);
const vec3 HEAD = vec3(0.953, 0.957, 0.961);
const float BEND = 1.45;

float flt(vec2 p) {
  vec2 q = (p - rect.xy) / rect.z * 0.5 + 0.5;
  vec2 k = clamp(q, 0.004, 0.996);
  vec2 d = texture(dist, k).rg;
  return mix(d.r, d.g, form.z) + length(q - k) * 2.0 * rect.z;
}
float map(vec3 p) {
  vec2 w = vec2(flt(p.xy), abs(p.z + form.x) - form.x) + form.y;
  return min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - form.y;
}
vec3 norm(vec3 p) {
  vec2 e = vec2(form.w, 0.0);
  return normalize(vec3(map(p + e.xyy) - map(p - e.xyy), map(p + e.yxy) - map(p - e.yxy), map(p + e.yyx) - map(p - e.yyx)) + 1e-7);
}
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float wave(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
}
float rows(vec2 q) {
  float l = (wave(q) + 0.4 * wave(q * 2.1 + 3.0)) * 13.0;
  float w = clamp(fwidth(l), 0.05, 0.6);
  return smoothstep(w * 1.3 + 0.05, 0.0, abs(fract(l) - 0.5)) * min(1.0, 0.02 / (w * w));
}
float lamp(vec3 d, vec3 n, vec3 u, vec2 s, float soft) {
  float k = dot(d, n);
  if (k <= 0.0) return 0.0;
  vec2 q = abs(vec2(dot(d, u), dot(d, cross(n, u))) / k) - s;
  return smoothstep(soft, -soft, max(q.x, q.y));
}
float room(vec3 d) {
  d = turn * d;
  d.y = -d.y;
  float v = 0.01 + 0.06 * smoothstep(-0.3, 1.0, d.y);
  v += 2.6 * lamp(d, normalize(vec3(-0.55, 0.72, 0.42)), normalize(vec3(0.8, 0.6, 0.0)), vec2(0.62, 0.26), 0.06);
  v += 1.5 * lamp(d, normalize(vec3(0.9, 0.25, 0.35)), vec3(0, 1, 0), vec2(1.1, 0.12), 0.05);
  v += 1.1 * lamp(d, normalize(vec3(-0.98, -0.1, 0.05)), vec3(0, 1, 0), vec2(1.2, 0.09), 0.05);
  v += 0.55 * lamp(d, normalize(vec3(0.15, -0.95, 0.25)), vec3(1, 0, 0), vec2(1.1, 0.16), 0.1);
  v += 0.9 * lamp(d, normalize(vec3(0.2, 0.5, -0.85)), normalize(vec3(1.0, 0.1, 0.0)), vec2(0.8, 0.16), 0.12);
  return v;
}
vec3 seen(vec3 o, vec3 d) {
  float down = min(d.z, -0.08);
  if (kind == 1) {
    vec2 q = (o + d * (-form.x * 2.0 - 0.12 - o.z) / down).xy;
    return PAGE + 0.82 * textureGrad(back, q * 0.42 + 0.5, dFdx(q) * 0.42, dFdy(q) * 0.42).r;
  }
  vec2 q = (o + d * (-0.6 - o.z) / down).xy;
  vec3 c = PAGE * 1.6 + 0.42 * rows(q * 1.55 + 4.0);
  if (tone.z <= 0.0 || d.z > -0.02) return c;
  vec2 w = ((o + d * (veil.z - o.z) / d.z).xy - pane.xy) / pane.zw;
  float on = smoothstep(1.0, 0.985, max(abs(w.x), abs(w.y)));
  vec2 g = w * 0.5 + 0.5;
  return mix(c, textureLod(back, g, 1.0).rgb * 0.92, on * tone.z);
}
float walk(vec3 o, vec3 d, float side, float far) {
  float t = 0.0;
  for (int i = 0; i < 48; i++) {
    float h = side * map(o + d * t);
    if (h < 0.0004) break;
    t += h;
    if (t > far) break;
  }
  return t;
}
vec3 glas(vec3 p, vec3 d, vec3 n) {
  float f = 0.04 + 0.96 * pow(1.0 - max(dot(n, -d), 0.0), 5.0);
  vec3 c = vec3(room(reflect(d, n)) * max(f, 0.11) * 2.0);
  vec3 g = refract(d, n, 1.0 / BEND), e = p - n * 0.004, b = vec3(0.0);
  float left = 1.0, len = 0.0;
  for (int i = 0; i < 3; i++) {
    float s = max(walk(e, g, -1.0, 1.2), 0.0);
    vec3 x = e + g * s, m = -norm(x), h = refract(g, m, BEND);
    len += s;
    float k = dot(h, h) < 0.01 ? 1.0 : 0.04 + 0.96 * pow(1.0 - max(dot(-g, m), 0.0), 5.0);
    if (i == 2) { k = min(k, 0.0); h = dot(h, h) < 0.01 ? g : h; }
    if (k < 0.999) b += left * (1.0 - k) * (seen(x, h) * 1.7 + room(h) * 0.5);
    left *= k;
    if (left < 0.03) break;
    g = reflect(g, m);
    e = x + m * 0.004;
  }
  return c + b * exp(-0.9 * len) + 0.05 * smoothstep(0.0, 0.2, len) + 0.34 * pow(1.0 - max(dot(n, -d), 0.0), 3.0);
}
void main() {
  vec2 at = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / size.z;
  vec3 way = ray * vec3(at, 1.0);
  float pix = length(ray[0]) / size.z;
  float leng = length(way);
  vec3 d = way / leng;
  pix /= leng;
  vec3 low = vec3(rect.xy - rect.z, -2.0 * form.x), high = vec3(rect.xy + rect.z, 0.0);
  vec3 a = (low - eye) / d, b = (high - eye) / d;
  vec3 lo = min(a, b), hi = max(a, b);
  float t = max(max(lo.x, max(lo.y, lo.z)) - pix * 2.0, 0.0), end = min(hi.x, min(hi.y, hi.z)) + pix * 2.0;
  if (end < t) discard;
  if (kind == 2) {
    vec3 p = eye + d * (-eye.z / d.z);
    col = vec4(0.0, 0.0, 0.0, tone.x * smoothstep(0.07, -0.05, flt(p.xy)));
    return;
  }
  float near = 9.0, best = t;
  for (int i = 0; i < 80; i++) {
    float h = map(eye + d * t);
    float r = h / max(pix * t, 1e-5);
    if (r < near) { near = r; best = t; }
    if (r < 0.12 || t > end) break;
    t += max(h, 0.0002);
  }
  float full = 1.0 - smoothstep(0.1, 1.1, near);
  if (full <= 0.0) discard;
  vec3 p = eye + d * best, n = norm(p);
  vec3 c = vec3(0.0);
  if (tone.x < 0.999 && tone.w < 0.999) {
    c = glas(p, d, n);
    c = c / (1.0 + 0.16 * max(c.r, max(c.g, c.b)));
    c *= vec3(0.992, 0.997, 1.0);
  }
  float face = mix(0.62, 1.0, clamp((turn * n).z, 0.0, 1.0));
  float run = (p.y - rect.y) / rect.z;
  float up = 1.12 - 2.24 * tone.w + 0.07 * sin(p.x * 9.0 + tone.w * 11.0) * sin(3.1416 * tone.w);
  float wet = tone.w > 0.999 ? 1.0 : smoothstep(-0.012, 0.012, run - up) * step(0.001, tone.w);
  float rim = smoothstep(0.05, 0.0, abs(run - up - 0.02)) * step(0.001, tone.w) * step(tone.w, 0.999);
  c = mix(c, HEAD * face, max(tone.x, wet));
  c += rim * 0.25 * (1.0 - wet * 0.6);
  c = mix(PAGE, min(c, 1.0), tone.y);
  if (fade.w > 0.0) {
    float s = (dot(at, fade.xy) - fade.z) / veil.x;
    c = mix(c, PAGE, fade.w * (1.0 - smoothstep(0.1, 1.04, s)));
    full *= 1.0 - fade.w * (1.0 - smoothstep(-0.05, 0.11, s));
  }
  col = vec4(c * full, full);
}`;
