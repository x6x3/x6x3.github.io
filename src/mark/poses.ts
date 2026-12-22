import type { Point, Pose } from './geometry';
import { bend, flex, type Rig } from './rig';

/** Angle and length of the half next to the hub, then of the half beyond the joint. */
type Reach = readonly [turn: number, length: number, turn: number, length: number];

const pose = (hub: Point, head: Point, reaches: readonly [Reach, Reach, Reach, Reach]): Pose => {
  const rig = { x: hub[0], y: hub[1], hx: head[0], hy: head[1], rx: 29, ry: 37 } as Rig;
  reaches.forEach(([a, m, b, n], i) => Object.assign(rig, { [`a${i}`]: a, [`m${i}`]: m, [`b${i}`]: b, [`n${i}`]: n }));
  return bend(rig);
};

export const STAND = pose([128, 168], [128, 57], [
  [-128, 40, -128, 40],
  [128, 40, 128, 40],
  [-41, 48, -41, 48],
  [41, 48, 41, 48],
]);

/** Leaning in to read something small, one arm out behind for balance. */
export const LOOK = pose([112, 160], [162, 58], [
  [-124, 46, -124, 40],
  [104, 46, 72, 42],
  [-34, 50, -42, 52],
  [46, 50, -4, 50],
]);

/** On an edge 189 down, legs over the side, chin on one hand. */
export const SIT = pose([104, 176], [112, 62], [
  [-114, 42, -44, 40],
  [108, 58, 208, 50],
  [80, 38, -14, 56],
  [92, 66, 12, 58],
]);

/** Both hands up around something held overhead. */
export const CARRY = pose([128, 172], [128, 102], [
  [-106, 60, -178, 104],
  [106, 60, 178, 104],
  [-30, 48, -44, 40],
  [42, 48, 10, 40],
]);

/** One step in four keys: land, take the weight, pass under the hub, push off. */
const STEP: [hub: Point, head: Point, back: Reach, front: Reach, standing: Reach, swinging: Reach][] = [
  [[128, 149], [150, 48], [-124, 48, -86, 46], [100, 46, 142, 46], [54, 54, 12, 54], [-34, 54, -84, 52]],
  [[128, 156], [154, 58], [-106, 48, -70, 46], [84, 46, 128, 46], [48, 54, -28, 54], [-14, 54, -98, 52]],
  [[128, 138], [151, 41], [-96, 48, -52, 46], [96, 46, 134, 46], [12, 54, -24, 54], [48, 54, -78, 50]],
  [[128, 141], [148, 38], [-112, 48, -72, 46], [112, 46, 148, 46], [-26, 54, -36, 54], [82, 54, 6, 50]],
];
const STRIDE = [...STEP, ...STEP].map(([hub, head, back, front, a, b], i) =>
  flex(pose(hub, head, i < 4 ? [back, front, a, b] : [back, front, b, a])),
);

/** Ground covered by one stride of `run`, in the units of the drawing. */
export const PACE = 287;

const curve = (a: number, b: number, c: number, d: number, t: number) =>
  b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));

/** Any moment of the run. Whole numbers are complete strides, and it runs backwards just as well. */
export function run(strides: number): Pose {
  const at = (((strides % 1) + 1) % 1) * 8;
  const i = Math.floor(at);
  const [a, b, c, d] = [7, 0, 1, 2].map((step) => STRIDE[(i + step) % 8]);
  const now = { ...b };
  for (const key of Object.keys(now) as (keyof Rig)[]) now[key] = curve(a[key], b[key], c[key], d[key], at - i);
  return bend(now);
}
