import { WAVE, type Pnt } from './geometry';
import { ELB, flex, hold, plc, type Rig } from './rig';

export const GRND = 238;

type Arm = readonly [leaves: number, points: number, length?: number];

const pose = (hub: Pnt, head: Pnt, arms: readonly [Arm, Arm], feet: readonly [Pnt, Pnt], knee = 1, leg = 98): Rig => {
  const [[a0, b0, l0 = 84], [a1, b1, l1 = 84]] = arms;
  const [[x2, y2], [x3, y3]] = feet;
  return {
    x: hub[0], y: hub[1], hx: head[0], hy: head[1], rx: 29, ry: 37, soft: ELB,
    a0, b0, l0, a1, b1, l1, x2, y2, l2: leg, k2: knee, x3, y3, l3: leg, k3: knee,
  };
};

export const MARK = flex(WAVE);

export const STND = pose([128, 150], [131, 42], [[-116, -124], [118, 128]], [[90, GRND], [167, GRND]], 0.7);

export const LOOK = pose([128, 156], [180, 62], [[-108, -134], [80, 116]], [[90, GRND], [178, GRND]]);

const LONG = 98;
export const PACE = 268;
export const LAND = 37;
const HELD = 0.33;
const PATH: readonly (readonly [at: number, fore: number, up: number])[] = [
  [0, LAND, 0],
  [HELD, LAND - PACE * HELD, 0],
  [0.44, -78, 36],
  [0.55, -64, 52],
  [0.67, -16, 41],
  [0.79, 42, 34],
  [0.91, 60, 13],
  [1, LAND, 0],
];

const crv = (a: number, b: number, c: number, d: number, t: number) => {
  const w = 1 - t;
  return a * w * w * (1 + 2 * t) + c * t * t * (3 - 2 * t) + t * w * (b * w - d * t);
};

function step(at: number, tall: number): Pnt {
  at -= Math.floor(at);
  if (at < HELD) return [LAND - PACE * at, 0];
  const last = PATH.length - 1;
  const i = PATH.findLastIndex(([when]) => when <= at);
  const [from, to] = [PATH[i], PATH[i + 1]];
  const long = to[0] - from[0];
  const slp = (k: number, side: 1 | 2) => {
    if (k === 1 || k === last) return side === 1 ? -PACE : k === 1 ? 200 : -90;
    return (PATH[k + 1][side] - PATH[k - 1][side]) / (PATH[k + 1][0] - PATH[k - 1][0]);
  };
  const [x, y] = ([1, 2] as const).map((side) => crv(from[side], slp(i, side) * long, to[side], slp(i + 1, side) * long, (at - from[0]) / long));
  return [x, y * tall];
}

export const beat = (t: number, late = 0) => Math.cos(4 * Math.PI * (t - 0.13 - late));
const swng = (t: number, late = 0) => Math.cos(2 * Math.PI * (t - late));

export const over = (rig: Rig, lean: number, high = 90): Rig => {
  const a = (lean * Math.PI) / 180;
  return { ...rig, hx: rig.x + high * Math.sin(a), hy: rig.y - high * Math.cos(a) };
};

export function run(t: number, spd = 1): Rig {
  const tall = 0.55 + 0.45 * spd;
  const [near, far] = [step(t, tall), step(t + 0.5, tall)];
  const [s, lag] = [swng(t, 0.02), swng(t, 0.07)];
  const fall = beat(t, 0.05);
  const x = 128 - 3 * swng(t);
  return over({
    x, y: 150 + (5 + 4 * spd) * beat(t), hx: 0, hy: 0,
    rx: 29 + 1.3 * fall, ry: 37 - 1.8 * fall, soft: 0.62,
    a0: 88, b0: 142, l0: 84,
    a1: -111 + 6 * s - 4 * beat(t, 0.08), b1: -56 + 9 * lag + 9 * beat(t, 0.08), l1: 80,
    x2: 128 + near[0], y2: GRND - near[1], l2: LONG, k2: 1,
    x3: 128 + far[0], y3: GRND - far[1], l3: LONG, k3: 1,
  }, 7 + 9 * spd + 1.5 * beat(t, 0.1), 89 - 3 * beat(t, 0.08));
}

export function pace(s: number, way = 1, spd = 1) {
  return plc(run((way > 0 ? s : -s) / PACE, spd), s - 128, way);
}

export const SIT: Rig = {
  ...pose([104, 176], [113, 63], [hold([104, 176], [38, 176], 82), hold([104, 176], [132, 116], 112)], [[136, 248], [184, 236]], 1, 104),
  l0: 82, l1: 112, l3: 116,
};

export const HOLD: Rig = {
  ...pose([128, 166], [128, 98], [[-112, -178, 138], [112, 178, 138]], [[90, GRND], [166, GRND]], 1), k2: -1,
};
