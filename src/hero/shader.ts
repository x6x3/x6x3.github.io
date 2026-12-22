export const vertex = /* glsl */ `
in vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }
`;

/**
 * The body is one skin over tubes, a ring and a drop. Its rounding is worked out from the distance to
 * the rim, so each pixel is solved at once: no steps along a ray, and an edge that is exact at any size.
 */
export const fragment = /* glsl */ `
precision highp float;
precision highp sampler2D;

uniform sampler2D uWall;
uniform vec2 uSize;
uniform vec2 uDots;
uniform vec3 uFrame;
uniform vec4 uCalm;
uniform vec2 uCell;
uniform float uTop;
uniform vec4 uTube[8];
uniform vec4 uRound[8];
uniform vec4 uReach;
uniform vec4 uDrop;
uniform vec3 uWay;
uniform vec4 uHead;
uniform vec4 uRing;
uniform vec2 uLean;
uniform vec2 uTurn;
uniform float uLoose;
uniform float uWritten;
uniform float uPull;
uniform vec4 uRipple[4];
uniform vec4 uTrail[9];
uniform float uWet;
out vec4 color;

const vec3 PAGE = vec3(9.0, 10.0, 11.0) / 255.0;
const vec3 HEX = vec3(0.345, 0.36, 0.38);
const vec3 INK = vec3(0.953, 0.957, 0.961);
const vec3 TINT = vec3(0.965, 0.985, 1.0);
/* Where the light comes from, seen from the front. */
const vec2 SUN = normalize(vec2(-0.62, -0.78));
const float FLAT = 0.8;
const float LIFT = 11.0;
const float JOIN = 4.4;
/* How much of the radius the rim takes. Narrower than on a button, so the words keep the middle. */
const float RIM = 0.45;

/** A direction out of the body; then distance to its rim, local radius and height above the wall. */
struct Skin { vec2 way; vec3 at; };

Skin blend(Skin a, Skin b, float k) {
  float h = clamp(0.5 + 0.5 * (b.at.x - a.at.x) / k, 0.0, 1.0);
  Skin s = Skin(mix(b.way, a.way, h), mix(b.at, a.at, h));
  s.at.x -= k * h * (1.0 - h);
  return s;
}

Skin tube(int i, vec2 p) {
  vec4 s = uTube[i];
  vec2 pa = p - s.xy, ba = s.zw - s.xy;
  float t = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0.0, 1.0);
  vec2 away = pa - ba * t;
  float l = length(away) + 1e-5;
  vec2 r = mix(uRound[i].xz, uRound[i].yw, t);
  return Skin(away / l, vec3(l - r.x, r));
}

Skin ring(vec2 p) {
  vec2 q = p - uHead.xy;
  q = vec2(q.x * uRing.x + q.y * uRing.y, q.y * uRing.x - q.x * uRing.y);
  vec2 g = q / (uHead.zw * uHead.zw);
  float k0 = length(q / uHead.zw), k1 = max(length(g), 1e-5);
  float d = k0 * (k0 - 1.0) / k1;
  g *= sign(d) / k1;
  float z = uRing.w + dot(q, uLean) / max(k0, 0.4);
  return Skin(vec2(g.x * uRing.x - g.y * uRing.y, g.y * uRing.x + g.x * uRing.y), vec3(abs(d) - uRing.z, uRing.z, z));
}

Skin drop(vec2 p) {
  vec2 e = p - uDrop.xy, across = vec2(-uWay.y, uWay.x);
  vec2 r = max(uDrop.zw, 0.5), q = vec2(dot(e, uWay.xy), dot(e, across));
  vec2 g = q / (r * r);
  float k0 = length(q / r), k1 = max(length(g), 1e-5);
  g /= k1;
  return Skin(uWay.xy * g.x + across * g.y, vec3(k0 * (k0 - 1.0) / k1 + max(0.0, 0.5 - uDrop.z), r.y, uWay.z));
}

Skin body(vec2 p) {
  Skin part[5];
  part[4] = ring(p);
  float least = part[4].at.x;
  for (int i = 0; i < 4; i++) {
    part[i] = blend(tube(i * 2, p), tube(i * 2 + 1, p), uLoose);
    least = min(least, part[i].at.x);
  }
  float join = max(JOIN, uLoose * 0.7), sum = 0.0;
  Skin all = Skin(vec2(0.0), vec3(0.0));
  for (int i = 0; i < 5; i++) {
    float w = exp((least - part[i].at.x) / join);
    sum += w;
    all.way += w * part[i].way;
    all.at += w * part[i].at;
  }
  all.way /= sum;
  all.at = vec3(least - join * log(sum), all.at.yz / sum);
  if (uDrop.z > -20.0) all = blend(all, drop(p), 18.0);
  return all;
}

float inside(vec2 q, vec4 box, float grow, float soft) {
  vec2 half_ = 0.5 * (box.zw - box.xy) + grow;
  vec2 d = abs(q - 0.5 * (box.xy + box.zw)) - half_;
  return 1.0 - smoothstep(0.0, soft, length(max(d, 0.0)));
}

float hash(vec2 p) {
  vec3 q = fract(p.xyx * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

vec2 cellOf(vec2 q) { return floor((q - uFrame.xy - 128.0 * uFrame.z) / uCell); }

/** How present the bytes are at a place on the wall. */
float presence(vec2 q, float grow, float soft) {
  float edge = smoothstep(uTop * 0.45, uTop * 0.45 + soft * 0.7, q.y) * smoothstep(0.0, soft * 0.55, uSize.y - q.y);
  float seen = edge * (1.0 - inside(q, uCalm, grow, soft));
  if (uWritten >= 1.0) return seen;
  float cell = hash(cellOf(q) + 200.0);
  return seen * smoothstep(cell * 0.75, cell * 0.75 + 0.25, uWritten);
}

float focus(vec2 q) {
  vec2 d = (q - uFrame.xy) / uFrame.z - vec2(128.0, 140.0);
  return mix(0.2, 1.0, exp(-dot(d, d) / 62000.0));
}

/** Rings that run out through the bytes where something touched them. */
vec2 ripple(vec2 p) {
  vec2 push = vec2(0.0);
  for (int i = 0; i < 4; i++) {
    vec4 r = uRipple[i];
    if (r.w <= 0.0) continue;
    vec2 e = p - r.xy;
    float l = length(e) + 1e-4, front = l - 16.0 - 130.0 * r.z;
    push += e / l * r.w * sin(front * 0.21) * exp(-front * front / 700.0);
  }
  return push;
}

/** Where drops have just run, the bytes stay readable for a while. */
float wet(vec2 q) {
  vec2 c = ((cellOf(q) + 0.5) * uCell) / uFrame.z + 128.0;
  float most = 0.0;
  for (int i = 0; i < 9; i++) {
    vec4 t = uTrail[i];
    if (t.w <= 0.0) continue;
    float wide = 1.0 - smoothstep(t.w * 0.55, t.w * 0.95, abs(c.x - t.x));
    float behind = t.z - c.y;
    most = max(most, wide * smoothstep(-4.0, 6.0, behind) * exp(-max(behind, 0.0) / 46.0) * smoothstep(-8.0, 8.0, c.y - t.y));
  }
  return most * uWet;
}

vec4 ground(vec2 px, vec2 p, Skin s, bool close) {
  float level = max(0.0, log2(float(textureSize(uWall, 0).y) / uDots.y)), d = s.at.x;
  vec2 q = px + ripple(p) * uFrame.z;
  float light = 1.0, haze = 0.0;
  if (close) {
    float near = exp(-max(d, 0.0) / 16.0) * (1.0 - smoothstep(28.0, 44.0, d));
    q += normalize(s.way + 1e-5) * near * uPull * uFrame.z;
    if (d < 36.0) {
      Skin c = body(p + SUN * (LIFT + 0.4 * s.at.z));
      float heft = smoothstep(2.0, 10.0, c.at.y), deep = clamp(-c.at.x / max(c.at.y, 1.0), 0.0, 1.0);
      float shade = 1.0 - smoothstep(-9.0, 13.0, c.at.x);
      float touch = exp(-max(d, 0.0) / 5.0) * smoothstep(2.0, 10.0, s.at.y);
      float lit = pow(deep, 2.0) * heft * exp(-max(d, 0.0) / 9.0) * 1.25 * smoothstep(0.0, 28.0, uSize.y - px.y);
      light = (1.0 - 0.66 * shade * heft) * (1.0 - 0.45 * touch) + 1.9 * lit;
      haze = 0.075 * lit + 0.035 * lit * lit;
    }
  }
  vec3 ink = textureLod(uWall, q / uSize, level).rgb;
  float here = presence(q, 34.0, min(120.0, uSize.x * 0.2)), shown = ink.r * here * focus(q);
  vec3 tone = HEX * shown;
  if (uWet > 0.0) {
    float w = wet(q);
    float turned = smoothstep(0.08, 0.3, w), letter = ink.g * here * (0.2 + 0.5 * w);
    shown = mix(shown, letter, turned);
    tone = mix(tone, INK * letter, turned);
  }
  return vec4(min(tone * light + TINT * haze, 1.0), clamp(max(shown, haze * 1.2), 0.0, 1.0));
}

/** The bend of the interface glass, measured from iOS: a quarter-round rim that throws light three times its width. */
float fold(float t, float wide) {
  float k = clamp(1.0 - t / wide, 0.0, 1.0);
  return 3.0 * wide * (1.0 - sqrt(1.0 - k * k));
}

/** The slope of the whole skin, as a lamp sees it. */
float swell(float s) { return FLAT * s / sqrt(max(1.0 - s * s, 2e-3)); }

vec3 flood(vec3 c, float amount) { return c + (1.0 - c) * min(amount * (0.19 + 1.2 * c), 1.0); }

float panel(vec2 at, vec2 half_, float round_, float soft) {
  vec2 d = abs(at) - half_ + round_;
  return 1.0 - smoothstep(-soft, soft, length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - round_);
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uDots.y - gl_FragCoord.y) / uDots * uSize;
  vec2 p = (px - uFrame.xy) / uFrame.z;
  float dot_ = uSize.y / uDots.y / uFrame.z;
  float grain = (hash(gl_FragCoord.xy) + hash(gl_FragCoord.yx + 71.0) - 1.0) / 255.0;
  Skin s;
  if (any(lessThan(p, uReach.xy)) || any(greaterThan(p, uReach.zw))) {
    color = ground(px, p, s, false);
    return;
  }
  s = body(p);
  float d = s.at.x;
  float cover = clamp(0.5 - d / dot_, 0.0, 1.0);
  vec4 wall = vec4(0.0);
  if (cover < 1.0) wall = ground(px, p, s, true);
  if (cover <= 0.0) {
    color = vec4(max(wall.rgb + grain * step(0.004, wall.a), 0.0), wall.a);
    return;
  }

  float r = max(s.at.y, 1.0);
  vec2 out_ = normalize(s.way + 1e-5);
  float at = clamp(1.0 + d / r, 0.0, 1.0);
  vec2 tilt = uTurn * (1.0 - at * at * at);
  float lift = LIFT + s.at.z;

  /* Six looks through the skin across the width of one pixel, each in its own colour of light. */
  vec3 seen = vec3(0.0);
  vec2 reach[6];
  float wide = min(20.0 / uFrame.z, RIM * r), high = 0.32 * (r * FLAT + lift);
  for (int i = 0; i < 6; i++) {
    float a = clamp(at + (float(i) - 2.5) / 6.0 * dot_ / r, 0.0, 1.0);
    float hue = i == 0 || i == 5 ? -1.0 : i == 1 || i == 4 ? 1.0 : 0.0;
    reach[i] = out_ * ((a - at - 0.1 * a) * r - fold((1.0 - a) * r, wide) * (1.0 + 0.016 * hue)) - tilt * high;
  }
  float spread = length(reach[5] - reach[0]) * uFrame.z / uSize.y * float(textureSize(uWall, 0).y);
  float level = max(0.0, log2(max(spread / 2.2, 1e-3)));
  for (int i = 0; i < 6; i++) {
    vec3 w = textureLod(uWall, (px + reach[i] * uFrame.z) / uSize, level).rgb;
    seen += max(w.g, w.b) * (i == 0 || i == 5 ? vec3(0.35, 0.075, 0.0) : i == 1 || i == 4 ? vec3(0.0, 0.075, 0.35) : vec3(0.15, 0.35, 0.15));
  }
  vec2 q = px + 0.5 * (reach[2] + reach[3]) * uFrame.z;
  float here = presence(q, 4.0, 40.0);
  float copy = inside(q, uCalm, 0.0, 8.0);
  seen *= max(here * 0.96, copy);

  vec3 n = normalize(vec3(out_ * swell(at) + tilt, 1.0));
  float facing = dot(out_, SUN);

  /* Clear, with light let in on the near side and gathered on the far one. */
  float across = dot(out_ * at, -SUN);
  float pool = smoothstep(0.4, 0.86, at) * (1.0 - smoothstep(0.9, 0.99, at)) * pow(max(0.0, -facing), 1.6);
  vec3 glass = PAGE * 1.04 + TINT * (0.066 + 0.02 * across + 0.17 * pool);
  glass *= 1.0 - 0.35 * smoothstep(0.7, 0.97, at) * (0.55 + 0.45 * facing);
  glass = mix(glass, INK, seen * (1.0 - 0.5 * smoothstep(0.84, 0.98, at)));

  /* One soft window up to the left, close enough that its picture ends somewhere along a limb. */
  vec3 ray = vec3(2.0 * n.z * n.xy, 2.0 * n.z * n.z - 1.0);
  float fresnel = 0.04 + 0.96 * pow(1.0 - n.z, 5.0);
  float up = max(ray.z, 0.02);
  vec2 w = p + ray.xy / up * 200.0 - vec2(-120.0, -210.0);
  w = vec2(dot(w, vec2(-SUN.y, SUN.x)), dot(w, SUN));
  float shine = panel(w, vec2(150.0, 120.0), 46.0, 15.0) * step(0.02, ray.z);
  shine *= 0.1 + 0.5 * smoothstep(-110.0, 125.0, w.y);
  vec2 g = w - vec2(-64.0, 74.0);
  float glint = exp(-dot(g, g) / 420.0);
  glass += TINT * (shine + glint * 0.75 + fresnel * (0.12 + 0.3 * max(facing, 0.0)));

  /* A hair of light on the very rim, brighter where the rim holds something bright. */
  float hair = clamp(1.0 + d / max(1.3 / uFrame.z, 1.5 * dot_), 0.0, 1.0);
  glass = flood(clamp(glass, 0.0, 1.0), hair * abs(facing) * (facing > 0.0 ? 2.1 : 1.3));

  color = mix(wall, vec4(clamp(glass + grain, 0.0, 1.0), 1.0), cover);
}
`;
