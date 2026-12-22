import { WAVE, type Point } from '../mark/geometry';

/** A stretch of glass between two points, with a radius at each end. */
export type Tube = { a: Point; b: Point; ra: number; rb: number };
export type Head = { at: Point; rx: number; ry: number; r: number; turn: number };
export type Shape = { head: Head; tubes: Tube[]; loose: number };

export type State = {
  /** 0 nothing has gathered yet, 1 the figure stands. */
  formed: number;
  /** Radians added to the raised arm. */
  arm: number;
  /** Radians the head leans. */
  nod: number;
  /** 0 the hero is in place, 1 it has left. */
  gone: number;
  /** Lower edge and height of the hero, in units of the mark. */
  floor: number;
  travel: number;
};

const LIMB = 15.6;
const RING = 13.6;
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

/** When each half limb lets go, how fast it falls, and where the wall takes it back. */
const FALL = [
  [0.1, 0.92, 0], [0.05, 1.08, 6],
  [0.14, 0.86, 2], [0.02, 1.0, 9],
  [0.16, 0.8, 4], [0.1, 0.9, 0],
  [0.18, 0.84, 7], [0.12, 0.96, 3],
];
const GATHER = [0.1, 0.3, 0.06, 0.34, 0.14, 0.26, 0.02, 0.38];

const drain = (y: number, floor: number, gone: number) =>
  (1 - smooth(floor - 60, floor - 10, y) * smooth(0.04, 0.3, gone)) * (1 - smooth(0.68, 0.9, gone));

export function shapeOf({ formed, arm, nod, gone, floor, travel }: State): Shape {
  const { head, hub, limbs } = WAVE;
  const drop = (t: number, speed: number) => (travel * speed * t * t) / (t + 0.09);

  const tubes = limbs.flatMap(([joint, tip], i) => {
    const turn = i === 1 ? arm : 0;
    const elbow = spin(joint, hub, turn * 0.45);
    const hand = spin(spin(tip, hub, turn * 0.45), elbow, turn);
    return [[hub, elbow] as const, [elbow, hand] as const].map(([from, to], half) => {
      const n = i * 2 + half;
      const [wait, speed, sway] = FALL[n];
      const grown = smooth(GATHER[n], GATHER[n] + 0.5, formed);
      const t = Math.max(0, gone - wait);
      const middle = lerp(from, to, 0.5);
      const fallen = drop(t, speed);
      const y = Math.min(middle[1] + fallen, floor);
      const radius = LIMB * smooth(0, 0.7, grown) * drain(y, floor, gone);
      const whole = smooth(0.35, 1, grown) * (1 - smooth(0, 0.2, t)) * smooth(0, LIMB * 0.8, radius);
      const tail = Math.min(16, fallen * 0.3, radius * 1.1) * (1 - whole);
      const end = (p: Point, up: number): Point => [
        mix(middle[0], p[0], whole) + sway * smooth(0, 0.4, t) * (n % 2 ? 1 : -1),
        mix(middle[1], p[1], whole) + y - middle[1] - up,
      ];
      return { a: end(from, tail), b: end(to, 0), ra: mix(radius, radius * 0.55, clamp01(tail / 16)), rb: radius };
    });
  });

  const t = Math.max(0, gone - 0.06);
  const open = smooth(0.45, 0.95, formed) * (1 - smooth(0.02, 0.24, t));
  const y = Math.min(head.at[1] + drop(t, 1.02), floor);
  const base: Point = [head.at[0] + 8, head.at[1] + head.ry + 14];
  const at = spin(head.at, base, nod);
  const r = mix(19, RING, open) * smooth(0.18, 0.6, formed) * drain(y, floor, gone);
  return {
    head: { at: [at[0] - 5 * smooth(0, 0.5, t), at[1] + y - head.at[1]], rx: mix(0.8, head.rx, open), ry: mix(1, head.ry, open), r, turn: nod },
    tubes,
    loose: mix(3, 13, Math.max(1 - smooth(0.75, 1, formed), smooth(0, 0.12, gone))),
  };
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
  const gap = (p: Point) => Math.hypot(p[0] - x, p[1] - y);
  return spots.reduce((best, p) => (gap(p) < gap(best) ? p : best));
}
