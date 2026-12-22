import { WAVE, type Point } from './geometry';
import { flex, hold, place, type Rig } from './rig';

/** The line his feet stand on. */
export const GROUND = 238;

type Arm = readonly [leaves: number, points: number, length?: number];

const pose = (hub: Point, head: Point, arms: readonly [Arm, Arm], feet: readonly [Point, Point], knees = 1, leg = 98): Rig => {
  const [[a0, b0, l0 = 84], [a1, b1, l1 = 84]] = arms;
  const [[x2, y2], [x3, y3]] = feet;
  return {
    x: hub[0], y: hub[1], hx: head[0], hy: head[1], rx: 29, ry: 37,
    a0, b0, l0, a1, b1, l1, x2, y2, l2: leg, k2: knees, x3, y3, l3: leg, k3: knees,
  };
};

export const MARK = flex(WAVE);

export const STAND = pose([128, 150], [131, 42], [[-116, -124], [118, 128]], [[90, GROUND], [167, GROUND]], 0.7);

/** Leaning in to read something small, one arm out behind for balance. */
export const LOOK = pose([128, 156], [180, 62], [[-108, -134], [80, 116]], [[90, GROUND], [178, GROUND]]);

const FACT = 98;
/** Where a foot is in one stride, from the moment it lands: ahead of the hub, and above the ground. */
export const PACE = 268;
export const LANDS = 42;
const HELD = 0.33;
const PATH: readonly (readonly [at: number, ahead: number, up: number])[] = [
  [0, LANDS, 0],
  [HELD, LANDS - PACE * HELD, 0],
  [0.45, -70, 40],
  [0.58, -40, 50],
  [0.71, 26, 37],
  [0.87, 62, 20],
  [1, LANDS, 0],
];

const curve = (a: number, b: number, c: number, d: number, t: number) => {
  const w = 1 - t;
  return a * w * w * (1 + 2 * t) + c * t * t * (3 - 2 * t) + t * w * (b * w - d * t);
};

/** Planted, a foot moves back exactly as fast as he moves on. In the air it folds, passes under and reaches out. */
function step(at: number): Point {
  at -= Math.floor(at);
  if (at < HELD) return [LANDS - PACE * at, 0];
  const last = PATH.length - 1;
  const i = PATH.findLastIndex(([when]) => when <= at);
  const [from, to] = [PATH[i], PATH[i + 1]];
  const long = to[0] - from[0];
  const slope = (k: number, side: 1 | 2) => {
    if (k === 1 || k === last) return side === 1 ? -PACE : k === 1 ? 180 : -110;
    return (PATH[k + 1][side] - PATH[k - 1][side]) / (PATH[k + 1][0] - PATH[k - 1][0]);
  };
  return [1, 2].map((side) => curve(from[side], slope(i, side as 1) * long, to[side], slope(i + 1, side as 1) * long, (at - from[0]) / long)) as unknown as Point;
}

const beat = (strides: number, late = 0) => Math.cos(4 * Math.PI * (strides - 0.13 - late));
const swing = (strides: number, late = 0) => Math.cos(2 * Math.PI * (strides - 0.02 - late));

/** Any moment of the run, facing right with the hub at 128. */
export function run(strides: number): Rig {
  const down = beat(strides);
  const [near, far] = [step(strides), step(strides + 0.5)];
  const s = swing(strides);
  const drag = swing(strides, 0.07);
  return {
    x: 128, y: 150 + 7 * down,
    hx: 158 + 3 * beat(strides, 0.08), hy: 47 + 7.5 * beat(strides, 0.05),
    rx: 29 + 0.8 * beat(strides, 0.03), ry: 37 - 1.2 * beat(strides, 0.03),
    a0: -110 - 10 * s, b0: -86 - 20 * drag, l0: 84,
    a1: 78 + 13 * s, b1: 130 + 6 * drag, l1: 84,
    x2: 128 + near[0], y2: GROUND - near[1], l2: FACT, k2: 1,
    x3: 128 + far[0], y3: GROUND - far[1], l3: FACT, k3: 1,
  };
}

/** From one footfall to the next, and how many he takes. */
export const STEP = PACE / 2;
export const STEPS = 5;
/** From the foot he has put down to his hub, once he stands over both. */
export const OVER = STAND.x - STAND.x2;
/** Where he stands before he sets off and where he pulls up, as distances run. */
export const ENDS = [LANDS + OVER, LANDS + OVER + STEPS * STEP] as const;

/** At a distance, in the middle of the run. The feet fall on the same spots both ways. */
export function pace(s: number, way = 1, speed = 0.6) {
  const rig = run((way > 0 ? s : 2 * LANDS - s) / PACE);
  rig.hx += 8 * (speed - 0.6);
  return place(rig, s - 128, way);
}

/** On an edge 189 down, one hand on it, legs over the side, chin in the other hand. */
export const SIT: Rig = {
  ...pose([104, 176], [113, 63], [hold([104, 176], [38, 176], 82), hold([104, 176], [132, 116], 112)], [[136, 248], [184, 236]], 1, 104),
  l0: 82, l1: 112, l3: 116,
};

/** Bent under something held overhead. */
export const CARRY: Rig = {
  ...pose([128, 166], [128, 98], [[-112, -178, 138], [112, 178, 138]], [[90, GROUND], [166, GROUND]], 1), k2: -1,
};
