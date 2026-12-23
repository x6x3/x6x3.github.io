import type { Pnt } from '../mark/geometry';
import { beat, GRND, LOOK, over, PACE, pace } from '../mark/poses';
import { bow, hand, type Rig } from '../mark/rig';
import { deck, DEEP, leaf, spot, WIDE, type Spot } from './mac';
import { HOME, road } from './road';

type Part = 'yaw' | 'tilt' | 'roll' | 'lean' | 'lid' | 'gx' | 'gy' | 'over' | 'pale' | 'way' | 'w0' | 'w1' | 'u0' | 'e0' | 'e1' | 'd0' | 'd1';
export type Act = Rig & Record<Part, number>;
export type Hand = { x: number; z: number; y: number };
export type Hans = readonly [Hand, Hand];

const HELD: Pick<Act, Part> = {
  yaw: -66, tilt: 13, roll: 0, lean: -19, lid: 0, gx: 82, gy: -30,
  over: 0, pale: 0, way: 1, w0: 1, w1: 0, u0: 0, e0: 0, e1: 0, d0: 1, d1: 1,
};

const LEG = 94;
export const REST: Act = {
  ...over({ ...LOOK, x: HOME, y: 168, soft: 0.85, x2: HOME - 64, x3: HOME + 63, y2: GRND, y3: GRND, l2: LEG, l3: LEG, k2: -1, k3: 1, a0: 104, b0: 122, l0: 84, a1: -113, b1: -113, l1: 78 }, 0, 108),
  ...HELD, gx: 84, gy: -52, lean: -16, pale: 1,
};

export const WORK: Act = {
  ...REST, x: HOME - 6, y: 222, hx: HOME + 14, hy: 82,
  x2: HOME + 104, l2: 140, k2: 1, x3: HOME + 138, l3: 162, k3: 1, l0: 200, l1: 190, soft: 0.55,
  yaw: -34, tilt: 24, lean: 0, lid: 111, gx: 128, gy: -62, over: 1, pale: 0, w0: 1, w1: 1, u0: 0, e0: 1, e1: 1, d0: -1, d1: -1,
};

export function flee(s: number, way: number, spd: number): Act {
  const t = (way * s) / PACE;
  const rig = pace(s, way, spd);
  return {
    ...rig, ...HELD, way, yaw: HELD.yaw * way, gx: HELD.gx * way,
    gy: 150 + HELD.gy + 4 * beat(t, 0.24) - rig.y, lean: (HELD.lean + 2.5 * beat(t, 0.3)) * way,
  };
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const near = (a: Pnt, b: Pnt, t: number): Pnt => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

export type Fig = { rig: Rig; at: Spot; over: boolean; pale: number; tips: readonly [Pnt, Pnt] };

export function pose(act: Act, keys: Hans): Fig {
  const rig = { ...act };
  const [gx, gy, size] = road(act.x + act.gx, act.y + act.gy);
  const at: Spot = { x: gx, y: gy, yaw: act.yaw, tilt: act.tilt, roll: act.roll, lean: act.lean, lid: act.lid, size };
  const back = (p: Pnt): Pnt => (size === 1 ? p : [act.x + act.gx + (p[0] - gx) / size, act.y + act.gy + (p[1] - gy) / size]);
  const key = ({ x, z, y }: Hand, dx: number, dy: number): Pnt => {
    const [u, v] = spot(at, deck(x, z, y));
    return [u + dx, v + dy];
  };
  const grip = spot(at, deck(60 * act.way, 150, -11));
  const rim = spot(at, leaf(at, 8 - WIDE / 2, DEEP + 3, 2));
  const from: Pnt = [act.x, act.y];
  const goal = [
    near(near([grip[0], grip[1] + 9 * size], [rim[0] - 4, rim[1] - 2], act.u0), key(keys[0], -5, 12), act.e0),
    near([act.x - 50, GRND], key(keys[1], -7, 11), act.e1),
  ];
  const tips = ([0, 1] as const).map((i) => {
    const w = act[`w${i}`];
    if (!w) return hand(act, i);
    const to = near(hand(act, i), back(goal[i]), w);
    const far = Math.hypot(to[0] - from[0], to[1] - from[1]);
    [rig[`a${i}`], rig[`b${i}`], rig[`l${i}`]] = bow(from, to, Math.max(act[`l${i}`], far * 1.002), act[`d${i}`] * act.way, act.soft);
    return to;
  }) as [Pnt, Pnt];
  return { rig, at, over: act.over > 0.5, pale: act.pale, tips };
}
