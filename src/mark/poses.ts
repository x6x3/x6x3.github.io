import { WAVE, type Pnt } from './geometry';
import { flex, hold, plc, type Rig } from './rig';

export const GRND = 238;

type Arm = readonly [leaves: number, points: number, length?: number];

const pose = (hub: Pnt, head: Pnt, arms: readonly [Arm, Arm], feet: readonly [Pnt, Pnt], knee = 1, leg = 98): Rig => {
  const [[a0, b0, l0 = 84], [a1, b1, l1 = 84]] = arms;
  const [[x2, y2], [x3, y3]] = feet;
  return {
    x: hub[0], y: hub[1], hx: head[0], hy: head[1], rx: 29, ry: 37,
    a0, b0, l0, a1, b1, l1, x2, y2, l2: leg, k2: knee, x3, y3, l3: leg, k3: knee,
  };
};

export const MARK = flex(WAVE);

export const STND = pose([128, 150], [131, 42], [[-116, -124], [118, 128]], [[90, GRND], [167, GRND]], 0.7);

export const LOOK = pose([128, 156], [180, 62], [[-108, -134], [80, 116]], [[90, GRND], [178, GRND]]);

const FACT = 98;
export const PACE = 268;
export const LAND = 42;
const HELD = 0.33;
const PATH: readonly (readonly [at: number, ahead: number, up: number])[] = [
  [0, LAND, 0],
  [HELD, LAND - PACE * HELD, 0],
  [0.45, -70, 40],
  [0.58, -40, 50],
  [0.71, 26, 37],
  [0.87, 62, 20],
  [1, LAND, 0],
];

const crv = (a: number, b: number, c: number, d: number, t: number) => {
  const w = 1 - t;
  return a * w * w * (1 + 2 * t) + c * t * t * (3 - 2 * t) + t * w * (b * w - d * t);
};

function step(at: number): Pnt {
  at -= Math.floor(at);
  if (at < HELD) return [LAND - PACE * at, 0];
  const last = PATH.length - 1;
  const i = PATH.findLastIndex(([when]) => when <= at);
  const [from, to] = [PATH[i], PATH[i + 1]];
  const long = to[0] - from[0];
  const slp = (k: number, side: 1 | 2) => {
    if (k === 1 || k === last) return side === 1 ? -PACE : k === 1 ? 180 : -110;
    return (PATH[k + 1][side] - PATH[k - 1][side]) / (PATH[k + 1][0] - PATH[k - 1][0]);
  };
  return [1, 2].map((side) => crv(from[side], slp(i, side as 1) * long, to[side], slp(i + 1, side as 1) * long, (at - from[0]) / long)) as unknown as Pnt;
}

const beat = (strd: number, late = 0) => Math.cos(4 * Math.PI * (strd - 0.13 - late));
const swng = (strd: number, late = 0) => Math.cos(2 * Math.PI * (strd - 0.02 - late));

export function run(strd: number): Rig {
  const down = beat(strd);
  const [near, far] = [step(strd), step(strd + 0.5)];
  const s = swng(strd);
  const drag = swng(strd, 0.07);
  return {
    x: 128, y: 150 + 7 * down,
    hx: 158 + 3 * beat(strd, 0.08), hy: 47 + 7.5 * beat(strd, 0.05),
    rx: 29 + 0.8 * beat(strd, 0.03), ry: 37 - 1.2 * beat(strd, 0.03),
    a0: -110 - 10 * s, b0: -86 - 20 * drag, l0: 84,
    a1: 78 + 13 * s, b1: 130 + 6 * drag, l1: 84,
    x2: 128 + near[0], y2: GRND - near[1], l2: FACT, k2: 1,
    x3: 128 + far[0], y3: GRND - far[1], l3: FACT, k3: 1,
  };
}

export const STEP = PACE / 2;
export const STPS = 5;
export const OVER = STND.x - STND.x2;
export const ENDS = [LAND + OVER, LAND + OVER + STPS * STEP] as const;

export function pace(s: number, way = 1, spd = 0.6) {
  const rig = run((way > 0 ? s : 2 * LAND - s) / PACE);
  rig.hx += 8 * (spd - 0.6);
  return plc(rig, s - 128, way);
}

export const SIT: Rig = {
  ...pose([104, 176], [113, 63], [hold([104, 176], [38, 176], 82), hold([104, 176], [132, 116], 112)], [[136, 248], [184, 236]], 1, 104),
  l0: 82, l1: 112, l3: 116,
};

export const HOLD: Rig = {
  ...pose([128, 166], [128, 98], [[-112, -178, 138], [112, 178, 138]], [[90, GRND], [166, GRND]], 1), k2: -1,
};
