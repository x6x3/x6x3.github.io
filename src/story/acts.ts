import { clip, type Key } from '../mark/clip';
import { CARRY, GROUND, MARK, STAND } from '../mark/poses';
import type { Rig } from '../mark/rig';

const both = (a: number, b: number): Partial<Rig> => ({ a0: -a, a1: a, b0: -b, b1: b });
const feet = (y2: number, y3 = y2): Partial<Rig> => ({ y2, y3 });

/** Down one floor: he gathers himself, hops off, and the load arrives a moment after he does. */
const down = (at: number): Key[] => [
  [at - 0.22, CARRY],
  [at - 0.07, { y: 176, hy: 110, ...both(108, 178) }],
  [at + 0.02, { y: 154, hy: 84, ...both(116, 177), ...feet(GROUND) }],
  [at + 0.11, { y: 158, hy: 88, ...both(119, 180), ...feet(224, 212) }],
  [at + 0.2, { y: 162, hy: 92, ...feet(GROUND) }],
  [at + 0.29, { y: 189, hy: 124, rx: 31.4, ry: 34.6, ...both(101, 176) }],
  [at + 0.48, { y: 162, hy: 93, rx: 28.8, ry: 37.2, ...both(114, 178) }],
  [at + 0.66, CARRY],
];

const over: Key[] = [
  [3.44, { ...CARRY }],
  [3.56, { y: 172, hy: 90, hx: 122, a1: 116, b1: 150, l1: 118, a0: -116, b0: -140, l0: 100 }],
  [3.74, { y: 160, hy: 62, hx: 138, a1: 96, b1: 92, l1: 92, a0: -112, b0: -120, l0: 84 }],
];

/** Both answers without a word: it is him, or it is not. In beats, one for each instruction. */
export const walker = (match: boolean) => clip(CARRY, [
  [0, { ...CARRY, y: 158, hy: 82, ...both(118, 180) }],
  [0.16, { y: 158, hy: 82, ...both(118, 180) }],
  [0.3, { y: 182, hy: 116, ...both(103, 176) }],
  [0.5, CARRY],
  ...[1, 2, 3].flatMap(down),
  ...over,
  ...(match
    ? [
      [3.92, { y: 176, hy: 66, hx: 118, a1: 112, b1: 96, l1: MARK.l1, a0: -104, b0: -100, l0: MARK.l0 }],
      [4.14, { ...MARK, y: 162, hy: 46, a1: 146, b1: 156, a0: -122, b0: -128 }],
      [4.4, MARK],
    ] as Key[]
    : [
      [3.98, { y: 158, hy: 58, hx: 136, a1: 88, b1: 80, a0: -100, b0: -92 }],
      [4.4, { ...STAND, y: 158, hy: 80, hx: 147, a1: 72, b1: 26, a0: -76, b0: -34, l0: 78, l1: 78, ry: 36.4 }],
    ] as Key[]),
], { hy: 0.02, b0: 0.03, b1: 0.03 });

/** The two characters as they are written: a 0, and an x beside it. */
const APART: Rig = {
  ...MARK, x: 127, y: 190, hx: 16, hy: 173, rx: 34, ry: 66,
  a0: -135, b0: -135, l0: 70, a1: 135, b1: 135, l1: 70, x2: 78, y2: 239, l2: 69.5, x3: 176, y3: 239, l3: 69.5,
};

/** The x holds out an arm, the 0 gets up on it and over, nearly goes too far, and is his head. From 0 to 1. */
export const climb = clip(APART, [
  [0, APART],
  [0.1, { hy: 187, hx: 15, rx: 40, ry: 52, a0: -112, b0: -96, x: 124, y: 193 }],
  [0.17, { hy: 140, hx: 24, rx: 30, ry: 64, a0: -98, b0: -84 }],
  [0.25, { hy: 98, hx: 50, rx: 31, ry: 56, l0: 72 }],
  [0.31, { hy: 122, hx: 64, rx: 37, ry: 47, a0: -98, b0: -76, x: 117, y: 199, a1: 128, b1: 146 }],
  [0.42, { hy: 74, hx: 96, rx: 30, ry: 47, a0: -122, b0: -132, l0: 74, x: 123, y: 194, a1: 112, b1: 104 }],
  [0.52, { hy: 92, hx: 143, rx: 33, ry: 41, a0: -108, b0: -84, x: 136, y: 201, a1: 104, b1: 84 }],
  [0.63, { hy: 84, hx: 108, rx: 31, ry: 41, a0: -126, b0: -140, x: 121, y: 193, a1: 122, b1: 138, l1: 78 }],
  [0.72, { hy: 88, hx: 120, a0: -112, b0: -106, x: 128, y: 197, a1: 112, b1: 98, l0: 78, l1: 92, l2: 74, l3: 74, x2: 74, x3: 180 }],
  [0.87, { hy: 51, hx: 107, rx: 28.4, ry: 38.4, a0: -120, b0: -124, x: 127, y: 163, a1: 144, b1: 156, l0: MARK.l0, l1: MARK.l1, l2: MARK.l2, l3: MARK.l3 }],
  [0.93, { x2: MARK.x2, x3: MARK.x3, y2: MARK.y2, y3: MARK.y3 }],
  [1, MARK],
], { b0: 0.012, b1: 0.015 });
