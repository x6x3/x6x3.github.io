import { clip, type Key } from '../mark/clip';
import type { Rig } from '../mark/rig';
import { REST, WORK, type Act } from './pose';

const move = (from: Act, keys: readonly (readonly [number, Partial<Act>])[]) => clip(from, keys as readonly Key[], { hx: 0.03, hy: 0.03 } as Partial<Rig>) as unknown as { (t: number): Act; long: number };

export const OPEN = move(REST, [
  [0.13, { y: 167, hx: 172, hy: 76, dx: 88, dy: 14, tilt: 80 }],
  [0.34, { y: 146, hx: 150, hy: 44, held: 1, dx: 97, dy: -8, tilt: 22, roll: 0, near: 1, keys: 0, l0: 72, x2: 90, x3: 170 }],
  [0.42, { lid: 4, y: 149 }],
  [0.62, { lid: 118, hx: 143, hy: 42, y: 148, dy: 2 }],
  [0.76, { lid: 103, dy: -6, keys: 0.9 }],
  [0.96, WORK],
]);

export const SHUT = move(WORK, [
  [0.14, { keys: 0, hx: 148, hy: 44, y: 147 }],
  [0.24, { lid: 100 }],
  [0.4, { lid: 0, y: 163, hx: 166, hy: 70, dy: 9, tilt: 20 }],
  [0.52, { y: 154, hy: 56, dy: 0, near: 1, held: 1, tilt: 26 }],
  [0.82, { ...REST }],
]);
