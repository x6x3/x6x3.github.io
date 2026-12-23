import type { Point } from '../mark/geometry';
import { ENDS, GROUND, LOOK } from '../mark/poses';
import { angle, hand, hold, type Rig } from '../mark/rig';
import { DEEP, leaf, spot, type Spot } from './tool';

type Part = 'yaw' | 'tilt' | 'roll' | 'lid' | 'held' | 'near' | 'keys' | 'dx' | 'dy' | 'tap';
export type Act = Rig & Record<Part, number>;

export const HOME = ENDS[1];
const CARY: Pick<Act, Part> = { yaw: -30, tilt: 74, roll: -8, lid: 0, held: 0, near: 0, keys: 0, dx: 104, dy: -8, tap: 0 };

export const pack = (rig: Rig): Act => ({ ...rig, ...CARY });

const far = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const REST = pack(LOOK);
export const WORK: Act = {
  ...REST, x: 126, y: 148, hx: 156, hy: 49, x2: 90, x3: 170, y2: GROUND, y3: GROUND, l0: 72,
  yaw: -30, tilt: 16, roll: 0, lid: 106, held: 1, near: 1, keys: 1, dx: 100, dy: -4,
};

export function pose(act: Act): { rig: Rig; at: Spot } {
  const rig = { ...act };
  const hub: Point = [act.x, act.y];
  const free = hand(act, 1);
  const zero = { x: 0, y: 0, yaw: act.yaw, tilt: act.tilt, roll: act.roll, lid: act.lid };
  const g = spot(zero, [lerp(-34, -8, act.held), -6, lerp(0, 4, act.held)]);
  const x = lerp(free[0] - g[0], act.x + act.dx, act.held);
  const y = lerp(free[1] - g[1], act.y + act.dy, act.held);
  const at = { ...zero, x, y };
  const put = (i: 0 | 1, to: Point, side: number) => {
    const long = Math.max(act[`l${i}`], far(hub, to));
    [rig[`a${i}`], rig[`b${i}`]] = hold(hub, to, long, side);
    rig[`l${i}`] = long;
  };
  if (act.held > 0) put(1, [x + g[0], y + g[1]], 1);
  if (act.near > 0) {
    const edge = spot(at, leaf(at, -26, DEEP - 1, 6));
    const key = spot(at, [-31, 13 - act.tap, 20]);
    const goal: Point = [lerp(edge[0], key[0], act.keys), lerp(edge[1], key[1], act.keys)];
    const from = hand(act, 0);
    const turn = lerp(angle(hub, from), angle(hub, goal), act.near) * (Math.PI / 180);
    const long = lerp(far(hub, from), far(hub, goal), act.near);
    put(0, [hub[0] + long * Math.sin(turn), hub[1] + long * Math.cos(turn)], -1);
  }
  return { rig, at };
}
