import { clip, type Key } from '../mark/clip';
import { GRND } from '../mark/poses';
import type { Rig } from '../mark/rig';
import { flee, REST, WORK, type Act } from './pose';
import { HOME, STOP } from './road';

const move = (from: Act, keys: readonly (readonly [number, Partial<Act>])[]) => clip(from, keys as readonly Key[], { hx: 0.02, hy: 0.03 } as Partial<Rig>) as unknown as { (t: number): Act; long: number };
const at = (x: number, y: number, hx: number, hy: number): Partial<Act> => ({ x: HOME + x, y, hx: HOME + hx, hy });
const feet = (x2: number, y2: number, x3: number, y3 = GRND): Partial<Act> => ({ x2: HOME + x2, y2, x3: HOME + x3, y3 });

export const SKID = move(flee(STOP, 1, 1), [
  [0.09, { ...at(-46, 156, -40, 66), ...feet(-104, 200, 14), a1: -98, b1: -60, lean: -8, gy: -36 }],
  [0.2, { ...at(-12, 172, -32, 86), ...feet(-58, 224, 46), a1: -116, b1: -96, lean: -27, gy: -40, rx: 30.4, ry: 35.4 }],
  [0.27, { ...feet(-50, GRND, 46) }],
  [0.38, { ...at(0, 160, 6, 71), ...feet(-50, GRND, 46), a1: -100, b1: -48, lean: -14, gy: -26, rx: 28.4, ry: 37.8 }],
]);

const LAP: Partial<Act> = { yaw: WORK.yaw, tilt: WORK.tilt, lean: 0, gx: WORK.gx, gy: WORK.gy };
const SEAT: Partial<Act> = { ...feet(104, GRND, 138), l2: WORK.l2, l3: WORK.l3, k2: 1, k3: 1 };

export const OPEN = move(REST, [
  [0.12, { ...at(-4, 178, 12, 84), ...feet(-10, 236, 46), pale: 0, w1: 0.5, a1: -70, b1: -30, k2: 0.6, k3: 1, gy: -34 }],
  [0.24, { ...at(-8, 206, 8, 92), ...feet(62, 224, 108), w1: 1, e1: 0, d1: 1, l1: 96, l2: 128, l3: 146, gx: 108, gy: -62, tilt: 19, yaw: -48, lean: -8, d0: -0.3, l0: 110 }],
  [0.34, { ...at(-7, 226, 14, 98), ...SEAT, ...LAP, gy: WORK.gy + 6, l0: 150, d0: -0.7, soft: 0.6, rx: 30.8, ry: 34.6 }],
  [0.42, { ...at(-6, 219, 6, 78), u0: 0.4, d0: -0.8, l0: 140, gy: WORK.gy - 3, rx: 28.6, ry: 37.6 }],
  [0.5, { ...at(-6, 222, 0, 82), u0: 1, w1: 1, e1: 0, lid: 0, d0: -0.8, l0: 130, gy: WORK.gy, over: 0, rx: WORK.rx, ry: WORK.ry }],
  [0.51, { over: 1 }],
  [0.66, { lid: 58, u0: 1, e0: 0, e1: 0, d1: 1, hx: HOME - 6, hy: 82 }],
  [0.74, { lid: 88, u0: 0.4, e0: 0.12, e1: 0.4, d1: -0.2, l0: 150, hx: HOME + 2 }],
  [0.84, { lid: 114, u0: 0, e0: 0.62, d0: -0.9, l0: 180, l1: 170, gy: WORK.gy + 1 }],
  [0.92, { e1: 1, u0: 0, d1: -0.9 }],
  [1.04, { ...WORK, u0: 0 }],
]);

export const SHUT = move(WORK, [
  [0.04, { e0: 1, e1: 1, u0: 0 }],
  [0.14, { e0: 0.3, u0: 0.3, d0: -0.9, l0: 160, hx: HOME + 4, hy: 80 }],
  [0.26, { e0: 0, u0: 1, d0: -0.8, l0: 130, lid: 108, hx: HOME - 6, hy: 82 }],
  [0.38, { hx: HOME - 8 }],
  [0.46, { lid: 8, e0: 0, u0: 1, e1: 0.5, d1: 0, l1: 150, hx: HOME + 6 }],
  [0.48, { lid: 0, gy: WORK.gy + 4, y: 224 }],
  [0.54, { over: 1 }],
  [0.55, { over: 0 }],
  [0.6, { ...at(-8, 224, 14, 88), e0: 0, e1: 0, u0: 0.3, d1: 1, gy: WORK.gy, w1: 1, l1: 96, ...LAP }],
  [0.74, { ...at(-6, 194, 20, 92), ...feet(36, 232, 72), w1: 0.8, pale: 0, u0: 0, k2: 0.6, k3: 1, gx: 98, gy: -50, tilt: 18, yaw: -52, lean: -14, d0: 0.1, l0: 100, soft: 0.8 }],
  [0.9, { ...at(0, 150, 10, 50), ...feet(-36, GRND, 42), w1: 0, k2: 0, k3: 0.4 }],
  [1.08, { ...REST }],
]);
