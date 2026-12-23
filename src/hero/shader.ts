export const vert = `
in vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }
`;

export const frag = `
precision highp float;
precision highp sampler2D;

uniform sampler2D uWl;
uniform vec2 uSz;
uniform vec2 uDts;
uniform vec3 uFrm;
uniform vec4 uClm;
uniform vec2 uCl;
uniform float uTop;
uniform vec4 uTb[8];
uniform vec4 uRnd[8];
uniform vec4 uRch;
uniform vec4 uDrp;
uniform vec3 uWay;
uniform vec4 uHd;
uniform vec4 uRng;
uniform vec2 uLn;
uniform vec2 uTrn;
uniform float uLs;
uniform float uWrt;
uniform float uPl;
uniform vec4 uRip[4];
uniform vec4 uTrl[9];
uniform float uWet;
out vec4 col;

const vec3 PAGE = vec3(9.0, 10.0, 11.0) / 255.0;
const vec3 HEX = vec3(0.345, 0.36, 0.38);
const vec3 INK = vec3(0.953, 0.957, 0.961);
const vec3 TINT = vec3(0.965, 0.985, 1.0);

const vec2 SUN = normalize(vec2(-0.62, -0.78));
const float FLAT = 0.8;
const float LIFT = 11.0;
const float JOIN = 4.4;

const float RIM = 0.45;

struct Skin { vec2 way; vec3 at; };

Skin blnd(Skin a, Skin b, float k) {
  float h = clamp(0.5 + 0.5 * (b.at.x - a.at.x) / k, 0.0, 1.0);
  Skin s = Skin(mix(b.way, a.way, h), mix(b.at, a.at, h));
  s.at.x -= k * h * (1.0 - h);
  return s;
}

Skin tube(int i, vec2 p) {
  vec4 s = uTb[i];
  vec2 pa = p - s.xy, ba = s.zw - s.xy;
  float t = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0.0, 1.0);
  vec2 away = pa - ba * t;
  float l = length(away) + 1e-5;
  vec2 r = mix(uRnd[i].xz, uRnd[i].yw, t);
  return Skin(away / l, vec3(l - r.x, r));
}

Skin ring(vec2 p) {
  vec2 q = p - uHd.xy;
  q = vec2(q.x * uRng.x + q.y * uRng.y, q.y * uRng.x - q.x * uRng.y);
  vec2 g = q / (uHd.zw * uHd.zw);
  float k0 = length(q / uHd.zw), k1 = max(length(g), 1e-5);
  float d = k0 * (k0 - 1.0) / k1;
  g *= sign(d) / k1;
  float z = uRng.w + dot(q, uLn) / max(k0, 0.4);
  return Skin(vec2(g.x * uRng.x - g.y * uRng.y, g.y * uRng.x + g.x * uRng.y), vec3(abs(d) - uRng.z, uRng.z, z));
}

Skin drop(vec2 p) {
  vec2 e = p - uDrp.xy, acrs = vec2(-uWay.y, uWay.x);
  vec2 r = max(uDrp.zw, 0.5), q = vec2(dot(e, uWay.xy), dot(e, acrs));
  vec2 g = q / (r * r);
  float k0 = length(q / r), k1 = max(length(g), 1e-5);
  g /= k1;
  return Skin(uWay.xy * g.x + acrs * g.y, vec3(k0 * (k0 - 1.0) / k1 + max(0.0, 0.5 - uDrp.z), r.y, uWay.z));
}

Skin body(vec2 p) {
  Skin part[5];
  part[4] = ring(p);
  float lst = part[4].at.x;
  for (int i = 0; i < 4; i++) {
    part[i] = blnd(tube(i * 2, p), tube(i * 2 + 1, p), uLs);
    lst = min(lst, part[i].at.x);
  }
  float join = max(JOIN, uLs * 0.7), sum = 0.0;
  Skin all = Skin(vec2(0.0), vec3(0.0));
  for (int i = 0; i < 5; i++) {
    float w = exp((lst - part[i].at.x) / join);
    sum += w;
    all.way += w * part[i].way;
    all.at += w * part[i].at;
  }
  all.way /= sum;
  all.at = vec3(lst - join * log(sum), all.at.yz / sum);
  if (uDrp.z > -20.0) all = blnd(all, drop(p), 18.0);
  return all;
}

float insd(vec2 q, vec4 box, float grow, float soft) {
  vec2 hlf = 0.5 * (box.zw - box.xy) + grow;
  vec2 d = abs(q - 0.5 * (box.xy + box.zw)) - hlf;
  return 1.0 - smoothstep(0.0, soft, length(max(d, 0.0)));
}

float hash(vec2 p) {
  vec3 q = fract(p.xyx * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

vec2 clof(vec2 q) { return floor((q - uFrm.xy - 128.0 * uFrm.z) / uCl); }

float prs(vec2 q, float grow, float soft) {
  float edge = smoothstep(uTop * 0.45, uTop * 0.45 + soft * 0.7, q.y) * smoothstep(0.0, soft * 0.55, uSz.y - q.y);
  float seen = edge * (1.0 - insd(q, uClm, grow, soft));
  if (uWrt >= 1.0) return seen;
  float cell = hash(clof(q) + 200.0);
  return seen * smoothstep(cell * 0.75, cell * 0.75 + 0.25, uWrt);
}

float foc(vec2 q) {
  vec2 d = (q - uFrm.xy) / uFrm.z - vec2(128.0, 140.0);
  return mix(0.2, 1.0, exp(-dot(d, d) / 62000.0));
}

vec2 rpl(vec2 p) {
  vec2 push = vec2(0.0);
  for (int i = 0; i < 4; i++) {
    vec4 r = uRip[i];
    if (r.w <= 0.0) continue;
    vec2 e = p - r.xy;
    float l = length(e) + 1e-4, frnt = l - 16.0 - 130.0 * r.z;
    push += e / l * r.w * sin(frnt * 0.21) * exp(-frnt * frnt / 700.0);
  }
  return push;
}

float wet(vec2 q) {
  vec2 c = ((clof(q) + 0.5) * uCl) / uFrm.z + 128.0;
  float most = 0.0;
  for (int i = 0; i < 9; i++) {
    vec4 t = uTrl[i];
    if (t.w <= 0.0) continue;
    float wide = 1.0 - smoothstep(t.w * 0.55, t.w * 0.95, abs(c.x - t.x));
    float back = t.z - c.y;
    most = max(most, wide * smoothstep(-4.0, 6.0, back) * exp(-max(back, 0.0) / 46.0) * smoothstep(-8.0, 8.0, c.y - t.y));
  }
  return most * uWet;
}

vec4 grnd(vec2 px, vec2 p, Skin s, bool shut) {
  float lvl = max(0.0, log2(float(textureSize(uWl, 0).y) / uDts.y)), d = s.at.x;
  vec2 q = px + rpl(p) * uFrm.z;
  float lght = 1.0, haze = 0.0;
  if (shut) {
    float near = exp(-max(d, 0.0) / 16.0) * (1.0 - smoothstep(28.0, 44.0, d));
    q += normalize(s.way + 1e-5) * near * uPl * uFrm.z;
    if (d < 36.0) {
      Skin c = body(p + SUN * (LIFT + 0.4 * s.at.z));
      float heft = smoothstep(2.0, 10.0, c.at.y), deep = clamp(-c.at.x / max(c.at.y, 1.0), 0.0, 1.0);
      float shd = 1.0 - smoothstep(-9.0, 13.0, c.at.x);
      float tch = exp(-max(d, 0.0) / 5.0) * smoothstep(2.0, 10.0, s.at.y);
      float lit = pow(deep, 2.0) * heft * exp(-max(d, 0.0) / 9.0) * 1.25 * smoothstep(0.0, 28.0, uSz.y - px.y);
      lght = (1.0 - 0.66 * shd * heft) * (1.0 - 0.45 * tch) + 1.9 * lit;
      haze = 0.075 * lit + 0.035 * lit * lit;
    }
  }
  vec3 ink = textureLod(uWl, q / uSz, lvl).rgb;
  float here = prs(q, 34.0, min(120.0, uSz.x * 0.2)), shwn = ink.r * here * foc(q);
  vec3 tone = HEX * shwn;
  if (uWet > 0.0) {
    float w = wet(q);
    float trnd = smoothstep(0.08, 0.3, w), ltr = ink.g * here * (0.2 + 0.5 * w);
    shwn = mix(shwn, ltr, trnd);
    tone = mix(tone, INK * ltr, trnd);
  }
  return vec4(min(tone * lght + TINT * haze, 1.0), clamp(max(shwn, haze * 1.2), 0.0, 1.0));
}

float fold(float t, float wide) {
  float k = clamp(1.0 - t / wide, 0.0, 1.0);
  return 3.0 * wide * (1.0 - sqrt(1.0 - k * k));
}

float swl(float s) { return FLAT * s / sqrt(max(1.0 - s * s, 2e-3)); }

vec3 floo(vec3 c, float amt) { return c + (1.0 - c) * min(amt * (0.19 + 1.2 * c), 1.0); }

float pnl(vec2 at, vec2 hlf, float rnd, float soft) {
  vec2 d = abs(at) - hlf + rnd;
  return 1.0 - smoothstep(-soft, soft, length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - rnd);
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uDts.y - gl_FragCoord.y) / uDts * uSz;
  vec2 p = (px - uFrm.xy) / uFrm.z;
  float dot_ = uSz.y / uDts.y / uFrm.z;
  float grn = (hash(gl_FragCoord.xy) + hash(gl_FragCoord.yx + 71.0) - 1.0) / 255.0;
  Skin s;
  if (any(lessThan(p, uRch.xy)) || any(greaterThan(p, uRch.zw))) {
    col = grnd(px, p, s, false);
    return;
  }
  s = body(p);
  float d = s.at.x;
  float cov = clamp(0.5 - d / dot_, 0.0, 1.0);
  vec4 wall = vec4(0.0);
  if (cov < 1.0) wall = grnd(px, p, s, true);
  if (cov <= 0.0) {
    col = vec4(max(wall.rgb + grn * step(0.004, wall.a), 0.0), wall.a);
    return;
  }

  float r = max(s.at.y, 1.0);
  vec2 out_ = normalize(s.way + 1e-5);
  float at = clamp(1.0 + d / r, 0.0, 1.0);
  vec2 tilt = uTrn * (1.0 - at * at * at);
  float lift = LIFT + s.at.z;

  vec3 seen = vec3(0.0);
  vec2 rch[6];
  float wide = min(20.0 / uFrm.z, RIM * r), high = 0.32 * (r * FLAT + lift);
  for (int i = 0; i < 6; i++) {
    float a = clamp(at + (float(i) - 2.5) / 6.0 * dot_ / r, 0.0, 1.0);
    float hue = i == 0 || i == 5 ? -1.0 : i == 1 || i == 4 ? 1.0 : 0.0;
    rch[i] = out_ * ((a - at - 0.1 * a) * r - fold((1.0 - a) * r, wide) * (1.0 + 0.016 * hue)) - tilt * high;
  }
  float sprd = length(rch[5] - rch[0]) * uFrm.z / uSz.y * float(textureSize(uWl, 0).y);
  float lvl = max(0.0, log2(max(sprd / 2.2, 1e-3)));
  for (int i = 0; i < 6; i++) {
    vec3 w = textureLod(uWl, (px + rch[i] * uFrm.z) / uSz, lvl).rgb;
    seen += max(w.g, w.b) * (i == 0 || i == 5 ? vec3(0.35, 0.075, 0.0) : i == 1 || i == 4 ? vec3(0.0, 0.075, 0.35) : vec3(0.15, 0.35, 0.15));
  }
  vec2 q = px + 0.5 * (rch[2] + rch[3]) * uFrm.z;
  float here = prs(q, 4.0, 40.0);
  float copy = insd(q, uClm, 0.0, 8.0);
  seen *= max(here * 0.96, copy);

  vec3 n = normalize(vec3(out_ * swl(at) + tilt, 1.0));
  float fcng = dot(out_, SUN);

  float acrs = dot(out_ * at, -SUN);
  float pool = smoothstep(0.4, 0.86, at) * (1.0 - smoothstep(0.9, 0.99, at)) * pow(max(0.0, -fcng), 1.6);
  vec3 glas = PAGE * 1.04 + TINT * (0.066 + 0.02 * acrs + 0.17 * pool);
  glas *= 1.0 - 0.35 * smoothstep(0.7, 0.97, at) * (0.55 + 0.45 * fcng);
  glas = mix(glas, INK, seen * (1.0 - 0.5 * smoothstep(0.84, 0.98, at)));

  vec3 ray = vec3(2.0 * n.z * n.xy, 2.0 * n.z * n.z - 1.0);
  float frsn = 0.04 + 0.96 * pow(1.0 - n.z, 5.0);
  float up = max(ray.z, 0.02);
  vec2 w = p + ray.xy / up * 200.0 - vec2(-120.0, -210.0);
  w = vec2(dot(w, vec2(-SUN.y, SUN.x)), dot(w, SUN));
  float shn = pnl(w, vec2(150.0, 120.0), 46.0, 15.0) * step(0.02, ray.z);
  shn *= 0.1 + 0.5 * smoothstep(-110.0, 125.0, w.y);
  vec2 g = w - vec2(-64.0, 74.0);
  float glnt = exp(-dot(g, g) / 420.0);
  glas += TINT * (shn + glnt * 0.75 + frsn * (0.12 + 0.3 * max(fcng, 0.0)));

  float hair = clamp(1.0 + d / max(1.3 / uFrm.z, 1.5 * dot_), 0.0, 1.0);
  glas = floo(clamp(glas, 0.0, 1.0), hair * abs(fcng) * (fcng > 0.0 ? 2.1 : 1.3));

  col = mix(wall, vec4(clamp(glas + grn, 0.0, 1.0), 1.0), cov);
}
`;
