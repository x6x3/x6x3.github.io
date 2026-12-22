export const vertex = /* glsl */ `
in vec3 position;
void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

/**
 * The body is a true volume: tubes and a ring joined by smooth unions. The view is straight down, so
 * each part's distance in the plane is found once and only the height is solved for along the ray.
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
uniform vec2 uRound[8];
uniform vec4 uReach;
uniform vec4 uDrop;
uniform vec2 uWay;
uniform vec4 uHead;
uniform vec3 uRing;
uniform float uLoose;
uniform float uWritten;
uniform float uPull;
out vec4 color;

const vec3 PAGE = vec3(9.0, 10.0, 11.0) / 255.0;
const vec3 HEX = vec3(0.345, 0.36, 0.38);
const vec3 INK = vec3(0.953, 0.957, 0.961);
const vec3 TINT = vec3(0.965, 0.985, 1.0);
const vec3 LIGHT = normalize(vec3(-0.52, -0.66, 0.62));
const float FLAT = 0.66;
const float LIFT = 7.0;
const float JOIN = 4.4;

float flatTo[8];
vec2 away[8];
float round_[8];
vec2 dropTo;
float bulk;
float ringTo;
vec2 ringAway;

void place(vec2 p) {
  float heft = 1e-9;
  bulk = 0.0;
  for (int i = 0; i < 8; i++) {
    vec4 s = uTube[i];
    vec2 pa = p - s.xy, ba = s.zw - s.xy;
    float t = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0.0, 1.0);
    away[i] = pa - ba * t;
    flatTo[i] = dot(away[i], away[i]);
    round_[i] = mix(uRound[i].x, uRound[i].y, t);
    float w = exp(-0.12 * (sqrt(flatTo[i]) - round_[i]));
    bulk += w * round_[i];
    heft += w;
  }
  vec2 e = p - uDrop.xy;
  dropTo = vec2(dot(e, uWay), dot(e, vec2(-uWay.y, uWay.x)));
  vec2 q = p - uHead.xy;
  q = vec2(q.x * uRing.x + q.y * uRing.y, q.y * uRing.x - q.x * uRing.y);
  vec2 g = q / (uHead.zw * uHead.zw);
  float k0 = length(q / uHead.zw), k1 = max(length(g), 1e-5);
  ringTo = k0 * (k0 - 1.0) / k1;
  g /= k1;
  float w = exp(-0.12 * (abs(ringTo) - uRing.z)), v = exp(-0.12 * (length(e) - uDrop.w));
  bulk = smoothstep(1.0, 9.0, (bulk + w * uRing.z + v * max(uDrop.w, 0.0)) / (heft + w + v));
  ringAway = ringTo * vec2(g.x * uRing.x - g.y * uRing.y, g.y * uRing.x + g.x * uRing.y);
}

vec4 tube(int i, float z) {
  float l = sqrt(flatTo[i] + z * z + 1e-3);
  return vec4(vec3(away[i], z) / l, l - round_[i]);
}

/** An ellipsoid, drawn out along the way it moves. */
vec4 drop(float z) {
  vec3 q = vec3(dropTo, z), r = max(uDrop.zww, 0.5);
  vec3 g = q / (r * r);
  float k0 = length(q / r), k1 = max(length(g), 1e-5);
  g /= k1;
  float shut = max(0.0, 0.5 - uDrop.z);
  return vec4(uWay * g.x + vec2(-uWay.y, uWay.x) * g.y, g.z, k0 * (k0 - 1.0) / k1 + shut);
}

vec4 blend(vec4 a, vec4 b, float k) {
  float h = clamp(0.5 + 0.5 * (b.w - a.w) / k, 0.0, 1.0);
  vec4 m = mix(b, a, h);
  m.w -= k * h * (1.0 - h);
  return m;
}

/** Gradient in xyz, distance in w. */
vec4 body(float z) {
  vec4 part[5];
  float least = 1e5;
  for (int i = 0; i < 4; i++) {
    part[i] = blend(tube(i * 2, z), tube(i * 2 + 1, z), 0.02 + uLoose - 3.0);
    least = min(least, part[i].w);
  }
  float l = sqrt(ringTo * ringTo + z * z + 1e-3);
  part[4] = vec4(vec3(ringAway, z) / l, l - uRing.z);
  least = min(least, part[4].w);
  float join = max(JOIN, uLoose * 0.6), sum = 0.0;
  vec3 g = vec3(0.0);
  for (int i = 0; i < 5; i++) {
    float w = exp((least - part[i].w) / join);
    sum += w;
    g += w * part[i].xyz;
  }
  vec4 all = vec4(g / sum, least - join * log(sum));
  return blend(all, drop(z), 20.0);
}

float inside(vec2 q, vec4 box, float grow, float soft) {
  vec2 half_ = 0.5 * (box.zw - box.xy) + grow;
  vec2 d = abs(q - 0.5 * (box.xy + box.zw)) - half_;
  return 1.0 - smoothstep(0.0, soft, length(max(d, 0.0)));
}

float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }

/** How present the bytes are at a place on the wall. */
float presence(vec2 q, float grow, float soft) {
  float edge = smoothstep(uTop * 0.45, uTop * 0.45 + soft * 0.7, q.y) * smoothstep(0.0, soft * 0.55, uSize.y - q.y);
  float cell = hash(floor((q - uFrame.xy - 128.0 * uFrame.z) / uCell));
  return edge * (1.0 - inside(q, uCalm, grow, soft)) * smoothstep(cell * 0.75, cell * 0.75 + 0.25, uWritten);
}

float focus(vec2 q) {
  vec2 d = (q - uFrame.xy) / uFrame.z - vec2(128.0, 140.0);
  return mix(0.2, 1.0, exp(-dot(d, d) / 62000.0));
}

/** One soft panel overhead to the left, brighter along its upper edge. */
float key(vec3 r, float soft) {
  vec3 u = normalize(cross(LIGHT, vec3(0.0, 0.0, 1.0))), v = cross(u, LIGHT);
  float a = dot(r, LIGHT);
  vec2 s = vec2(dot(r, u), dot(r, v)) / max(a, 1e-3);
  float panel = (1.0 - smoothstep(0.4 - soft, 0.5 + soft * 2.0, abs(s.x))) * (1.0 - smoothstep(0.3 - soft, 0.3 + soft, abs(s.y)));
  return step(0.0, a) * panel * (0.25 + 4.2 * smoothstep(-0.34, 0.26, s.y));
}

vec3 look(vec2 q) { return texture(uWall, q / uSize).rgb; }

/** The bare wall. Its level is given, since neighbouring pixels may take different branches. */
float bytes(vec2 q) {
  float level = max(0.0, log2(float(textureSize(uWall, 0).y) / uDots.y));
  return textureLod(uWall, q / uSize, level).r;
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uDots.y - gl_FragCoord.y) / uDots * uSize;
  vec2 p = (px - uFrame.xy) / uFrame.z;
  float dot_ = uSize.y / uDots.y / uFrame.z;
  if (any(lessThan(p, uReach.xy)) || any(greaterThan(p, uReach.zw))) {
    float shown = bytes(px) * presence(px, 34.0, min(120.0, uSize.x * 0.2)) * focus(px);
    color = vec4(HEX * shown, shown);
    return;
  }
  place(p);
  vec4 rim = body(0.0);
  float d = rim.w;
  vec2 out_ = normalize(rim.xy + 1e-5);
  float cover = clamp(0.5 - d / dot_, 0.0, 1.0);

  vec4 wall = vec4(0.0);
  if (cover < 1.0) {
    float near = exp(-max(d, 0.0) / 16.0) * (1.0 - smoothstep(28.0, 44.0, d));
    vec2 q = px + out_ * near * uPull * uFrame.z;
    float under = d + dot(out_, LIGHT.xy) * 13.0;
    float shade = 1.0 - 0.72 * bulk * (1.0 - smoothstep(-6.0, 20.0, under));
    float gather = (1.0 - smoothstep(0.0, 15.0, abs(under + 3.0))) * max(0.0, dot(out_, -normalize(LIGHT.xy))) * bulk * smoothstep(0.0, 28.0, uSize.y - px.y);
    float shown = bytes(q) * presence(q, 34.0, min(120.0, uSize.x * 0.2)) * focus(q) * (1.0 + 1.1 * near * near);
    wall.rgb = HEX * shown * shade + vec3(0.085, 0.088, 0.094) * gather * gather;
    wall.a = max(shown, 0.09 * gather);
  }
  if (d > 2.0 * dot_) {
    color = wall;
    return;
  }

  float z = 34.0;
  vec4 s;
  for (int i = 0; i < 6; i++) {
    s = body(z);
    z = max(0.0, z - s.w / max(s.z, 0.05));
  }
  vec3 n = normalize(vec3(s.xy, s.z / FLAT + 1e-4));
  float depth = z * FLAT + LIFT;

  vec3 seen = vec3(0.0);
  for (int i = 0; i < 3; i++) {
    vec3 t = refract(vec3(0.0, 0.0, -1.0), n, 1.0 / (1.46 + 0.007 * float(i)));
    vec2 q = px + t.xy / -t.z * depth * uFrame.z;
    vec3 w = look(q);
    seen[i] = max(w.g * presence(q, 4.0, 40.0) * 0.86, w.b);
  }

  float slope = 1.0 - n.z;
  float across = dot(n.xy, -normalize(LIGHT.xy));
  float gathered = pow(max(0.0, across), 1.5) * smoothstep(0.95, 0.35, slope);
  vec3 glass = PAGE + TINT * (0.05 + 0.03 * across + 0.22 * gathered);
  glass = mix(glass, INK, seen * (1.0 - 0.8 * smoothstep(0.5, 0.96, slope)));
  glass *= 1.0 - 0.4 * smoothstep(0.62, 1.0, slope);
  float edge = smoothstep(0.62, 0.9, slope);
  vec2 beside = px + n.xy * (26.0 - 30.0 * edge) * uFrame.z * 0.5;
  glass += HEX * 1.3 * edge * look(beside).r * presence(beside, 34.0, min(120.0, uSize.x * 0.2));

  vec3 r = vec3(2.0 * n.z * n.xy, 2.0 * n.z * n.z - 1.0);
  float fresnel = 0.04 + 0.96 * pow(1.0 - n.z, 4.0);
  float sky = 0.1 + 0.5 * smoothstep(-0.4, 1.0, -r.y);
  float back = key(vec3(-r.xy, r.z), 0.24) * 0.05 * (1.0 - fresnel);
  float bright = mix(4.6, 1.5, inside(px, uCalm, 0.0, 40.0));
  glass += TINT * (fresnel * (key(r, 0.09) * bright + sky) + back);

  color = mix(wall, vec4(min(glass, 1.0), 1.0), cover);
}
`;
