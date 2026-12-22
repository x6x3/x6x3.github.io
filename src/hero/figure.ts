import { WAVE, type Point } from '../mark/geometry';

export type Solid = readonly [x: number, y: number, z: number];
export type Turn = readonly [yaw: number, pitch: number];
/** A stretch of glass between two points, with a radius at each end. */
export type Tube = { a: Solid; b: Solid; ra: number; rb: number };
/** `lean` is how fast the ring comes forward to the right and downwards. */
export type Head = { at: Solid; rx: number; ry: number; r: number; turn: number; lean: Turn };
/** Where a drop has run down the wall: its column, from, to, and how wide. */
export type Trail = readonly [x: number, from: number, to: number, wide: number];
export type Shape = { head: Head; tubes: Tube[]; loose: number; turn: Turn; trails: Trail[]; wet: number };

export type State = {
  /** Seconds since the first drop appeared. */
  time: number;
  /** Radians added to the raised arm, and to its lower half, which follows. */
  arm: number;
  hand: number;
  /** Radians the head leans. */
  nod: number;
  /** Where the body looks, and where its far ends still do. */
  turn: Turn;
  tips: Turn;
  /** 0 the hero is in place, 1 it has left. */
  gone: number;
  /** Lower edge and height of the hero, in units of the mark. */
  floor: number;
  travel: number;
};

/** The figure stands after this many seconds. */
export const STAND = 1.7;

const LIMB = 15.6;
const RING = 13.6;
const PIVOT: Solid = [128, 150, -22];
const FAR = 760;
/** How far each part stands off the wall: the raised arm reaches for the visitor. */
const DEEP = { hub: 0, head: 7, tips: [6, 20, -5, 3], joints: [2, 9, -3, 1] };

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const smooth = (from: number, to: number, v: number) => {
  const t = clamp01((v - from) / (to - from));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp = (a: Point, b: Point, t: number): Point => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
const spin = ([x, y]: Point, [cx, cy]: Point, angle: number): Point => {
  const [s, c] = [Math.sin(angle), Math.cos(angle)];
  return [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c];
};
const gap = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** Lets go of rest and settles, heavy, with a breath of overshoot. */
const settle = (t: number, rate: number) =>
  t <= 0 ? 0 : t * rate > 14 ? 1 : 1 - Math.exp(-0.82 * rate * t) * (Math.cos(0.57 * rate * t) + 1.44 * Math.sin(0.57 * rate * t));

/** The radius that keeps `volume` in a rod of this length with round ends. */
function girth(volume: number, length: number, ends = 1) {
  let r = LIMB;
  for (let i = 0; i < 5; i++) {
    const over = Math.PI * r * r * length + (4 / 3) * Math.PI * ends * r ** 3 - volume;
    r = Math.max(1, r - over / (2 * Math.PI * r * length + 4 * Math.PI * ends * r * r + 1e-6));
  }
  return r;
}
const rod = (length: number) => Math.PI * LIMB * LIMB * length + (4 / 3) * Math.PI * LIMB ** 3;
/** Nothing thinner than this holds together; it lets go of its neighbours too. */
const thin = (r: number) => r - 34 * (1 - smooth(0, 5, r));

/** Where each drop condenses, and when. The last one becomes the head. */
const BORN = [
  [58, 118, 0.1], [22, 172, 0.0], [176, 128, 0.16], [226, 96, 0.04],
  [92, 232, 0.12], [34, 236, 0.2], [170, 226, 0.06], [222, 214, 0.14],
  [112, 44, 0.02],
] as const;
/** When each half limb lets go, how fast it runs, and the drop below that takes it in. */
const FALL = [
  [0.12, 0.98, 4], [0.05, 1.2, 5],
  [0.15, 0.94, 6], [0.03, 1.12, 7],
  [0.17, 0.86, -1], [0.09, 0.9, -1],
  [0.2, 0.82, -1], [0.13, 0.95, -1],
] as const;
const HEAD_FALL = [0.09, 0.93] as const;

function project([x, y, z]: Solid, [yaw, pitch]: Turn): { at: Solid; scale: number } {
  const [dx, dy, dz] = [x - PIVOT[0], y - PIVOT[1], z - PIVOT[2]];
  const [sy, cy, sp, cp] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)];
  const z1 = dz * cy - dx * sy;
  const z2 = z1 * cp - dy * sp + PIVOT[2];
  const scale = 1 + (z2 - z) / FAR;
  return { at: [PIVOT[0] + (dx * cy + dz * sy) * scale, PIVOT[1] + (dy * cp + z1 * sp) * scale, z2], scale };
}
const between = (a: Turn, b: Turn, t: number): Turn => [mix(a[0], b[0], t), mix(a[1], b[1], t)];

/** The drops that run down: how far each has come, once it has let go. */
const run = (t: number, speed: number, travel: number, n: number) => {
  const far = (travel * speed * t * t) / (t + 0.1);
  return far + 5 * Math.sin(far / 19 + n * 2.1) * smooth(0, 60, far);
};

export function shapeOf({ time, arm, hand, nod, turn, tips, gone, floor, travel }: State): Shape {
  const { head, hub: heart, limbs } = WAVE;
  const sag = smooth(0, 0.2, gone);
  const up = settle(time - 0.78, 7.5);
  const hub: Point = [heart[0], heart[1] + 30 * (1 - up) + 9 * sag];
  const shift = hub[1] - heart[1];
  const drain = (y: number) => (1 - smooth(floor - 74, floor - 16, y) * smooth(0.04, 0.3, gone)) * (1 - smooth(0.7, 0.92, gone));
  const pulse = 5 * Math.sin((time - 0.72) * 15) * Math.exp(-6 * Math.max(0, time - 0.72)) * smooth(0.66, 0.74, time);

  type Part = { a: Point; b: Point; ra: number; rb: number; za: number; zb: number; from: Point; ran: number };
  const parts: Part[] = limbs.flatMap(([joint, tip], i) => {
    const raise = i === 1 ? arm + 0.75 * (1 - settle(time - 0.98, 6.2)) + 0.34 * sag : 0;
    const follow = i === 1 ? hand + 0.3 * (1 - settle(time - 1.06, 6.2)) : 0;
    const droop = sag * [20, 26, -4, -6][i];
    const move = ([x, y]: Point): Point => [x, y + shift];
    const elbow = spin(move(joint), hub, raise * 0.6);
    const far = spin(spin(move(tip), hub, raise * 0.6), elbow, raise * 0.4 + follow);
    const end: Point = [far[0] + (i % 2 ? 1 : -1) * 5 * sag, far[1] + droop];
    const long = settle(time - [0.92, 1.0, 0.78, 0.84][i], 7);
    return [[hub, elbow] as const, [elbow, end] as const].map(([p, q], half) => {
      const n = i * 2 + half;
      const [bx, by, wait] = BORN[n];
      const spot: Point = [hub[0] + 13 * Math.cos(n * 2.4), hub[1] + 13 * Math.sin(n * 2.4) + (n % 2 ? pulse : -pulse)];
      const way = clamp01((time - wait - 0.12) / 0.56);
      const home = way * way * (2.3 - 1.3 * way);
      const [ox, oy] = [(bx - spot[0]) * (1 - home), (by - spot[1]) * (1 - home) + 7 * home * (1 - home)];
      const place = (at: Point): Point => [mix(spot[0], at[0], long) + ox, mix(spot[1], at[1], long) + oy];
      const [a, b] = [place(p), place(q)];
      const grown = smooth(wait, wait + 0.3, time);
      const volume = rod(gap(p, q));
      const r = girth(volume, gap(a, b)) * Math.cbrt(grown);

      const [hold, speed] = FALL[n];
      const t = Math.max(0, gone - hold);
      const middle = lerp(a, b, 0.5);
      const ran = run(t, speed, travel, n);
      const freed = smooth(0, 0.075, t);
      const tail = Math.min(ran, 44) * (1 - 0.7 * smooth(60, 190, ran));
      const bead = girth(volume, tail * 0.4) * 0.92;
      const bottom: Point = [middle[0], middle[1] + ran];
      return {
        a: lerp(a, [bottom[0], bottom[1] - tail], freed), b: lerp(b, bottom, freed),
        ra: mix(r * (1 - 0.14 * sag * (half ? 1 : 0.4)), mix(bead, bead * 0.22, clamp01(tail / 40)), freed),
        rb: mix(r * (1 + 0.1 * sag * half), bead, freed),
        za: mix(half ? DEEP.joints[i] : DEEP.hub, 0, freed), zb: mix(half ? DEEP.tips[i] : DEEP.joints[i], 0, freed),
        from: middle, ran,
      };
    });
  });

  const trails: Trail[] = parts.map(({ b, rb, from, ran }) => [b[0], from[1], b[1], ran > 6 ? rb * 1.15 : 0]);
  /* A faster drop that reaches a slower one is taken in: their glass adds up and they run on as one. */
  FALL.forEach(([, , below], n) => {
    if (below < 0) return;
    const [mine, other] = [parts[n], parts[below]];
    const taken = 1 - smooth(-4, 20, other.b[1] - mine.b[1]);
    if (!taken || !mine.ran || !other.ran) return;
    const whole = Math.cbrt(other.rb ** 3 + taken * mine.rb ** 3) / other.rb;
    const over = Math.max(0, mine.b[1] - other.b[1]);
    const move = (p: Point): Point => [mix(p[0], other.b[0], taken), p[1] - over];
    Object.assign(mine, { a: move(mine.a), b: move(mine.b), ra: mine.ra * Math.cbrt(1 - taken), rb: mine.rb * Math.cbrt(1 - taken) });
    Object.assign(other, { ra: other.ra * whole, rb: other.rb * whole });
  });

  const tubes = parts.map(({ a, b, ra, rb, za, zb }, n): Tube => {
    const tip = n % 2;
    const left = drain(b[1]);
    const [p, q] = [
      project([a[0], Math.min(a[1], floor), za], between(turn, tips, tip ? 0.45 : 0)),
      project([b[0], Math.min(b[1], floor), zb], between(turn, tips, tip ? 1 : 0.45)),
    ];
    return { a: p.at, b: q.at, ra: thin(ra * left * p.scale), rb: thin(rb * left * q.scale) };
  });

  const [hold, speed] = HEAD_FALL;
  const t = Math.max(0, gone - hold);
  const ran = run(t, speed, travel, 9);
  const rise = settle(time - 0.86, 7);
  const open = smooth(0.98, 1.42, time) * (1 - smooth(0.02, 0.17, t));
  const [bx, by, wait] = BORN[8];
  const way = clamp01((time - wait - 0.12) / 0.6);
  const home = way * way * (2.3 - 1.3 * way);
  const neck: Point = [head.at[0] + 8, head.at[1] + head.ry + 14 + shift];
  const stand = spin([head.at[0], head.at[1] + shift], neck, nod);
  const seat: Point = [hub[0] - 4, hub[1] - 12];
  const crown: Point = [mix(seat[0], stand[0], rise) + (bx - seat[0]) * (1 - home), mix(seat[1], stand[1], rise) + (by - seat[1]) * (1 - home) + ran];
  const round = 2 * Math.PI * Math.sqrt((head.rx ** 2 + head.ry ** 2) / 2);
  const r = girth(Math.PI * RING * RING * round, round * open, 1 - open) * Math.cbrt(smooth(wait, wait + 0.3, time));
  const look = between(turn, tips, 0.6);
  const face = project([crown[0], Math.min(crown[1], floor), mix(0, DEEP.head, open)], look);
  trails.push([crown[0], head.at[1], crown[1], ran > 6 ? r * 1.1 : 0]);

  return {
    head: {
      at: face.at, turn: nod, lean: [-Math.tan(look[0]), -Math.tan(look[1])],
      rx: Math.max(3, head.rx * open * Math.cos(look[0]) * face.scale), ry: Math.max(3.6, head.ry * open * Math.cos(look[1]) * face.scale),
      r: thin(r * drain(crown[1]) * face.scale),
    },
    tubes, turn, trails,
    loose: mix(0.02, 13, Math.max(1 - smooth(1.0, STAND, time), smooth(0, 0.12, gone))),
    wet: smooth(0.04, 0.12, gone) * (1 - smooth(0.7, 0.95, gone)),
  };
}

/** The greeting: a small dip first, two waves, then the arm comes to rest. Seconds in, radians out. */
const WAVES = [[0, 0], [0.17, 0.09], [0.42, -0.27], [0.65, 0.1], [0.88, -0.2], [1.1, 0.045], [1.32, 0]] as const;
export const GREET = 1.32;
export function greet(t: number) {
  if (t <= 0 || t >= GREET) return 0;
  const i = WAVES.findIndex(([at]) => at > t);
  const [[from, a], [to, b]] = [WAVES[i - 1], WAVES[i]];
  return mix(a, b, smooth(from, to, t));
}

/** Where on the figure's skeleton a drop would come to rest. */
export function nearest([x, y]: Point): Point {
  const { head, hub, limbs } = WAVE;
  const angle = Math.atan2((y - head.at[1]) / head.ry, (x - head.at[0]) / head.rx);
  const spots: Point[] = [[head.at[0] + Math.cos(angle) * head.rx, head.at[1] + Math.sin(angle) * head.ry]];
  for (const [, tip] of limbs) {
    const [dx, dy] = [tip[0] - hub[0], tip[1] - hub[1]];
    spots.push(lerp(hub, tip, clamp01(((x - hub[0]) * dx + (y - hub[1]) * dy) / (dx * dx + dy * dy))));
  }
  return spots.reduce((best, p) => (gap(p, [x, y]) < gap(best, [x, y]) ? p : best));
}
