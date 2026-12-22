import { clip, play, type Clip } from './clip';
import { WAVE, type Pose } from './geometry';
import { MARK, SIT } from './poses';
import { draw, type Channel, type Rig } from './rig';

/** Hands and head trail what moves them, in seconds. */
const LATE: Partial<Record<Channel, number>> = { b0: 0.06, b1: 0.035, a0: 0.03, hx: 0.05, hy: 0.04 };

/** The arm dips, rises, and the hand swings from the elbow while the body answers. */
export const wave = clip(MARK, [
  [0.15, { a1: 122, b1: 92, y: 173, x: 125.6, hy: 64, hx: 113, a0: -106, b0: -104, rx: 30.2, ry: 35.6 }],
  [0.4, { a1: 150, b1: 170, y: 165.4, x: 128, hy: 53, hx: 102, a0: -121, b0: -116, rx: 28.4, ry: 38 }],
  [0.58, { a1: 141, b1: 108, y: 167.4, hx: 105, hy: 55.5, a0: -111, b0: -118, rx: 29, ry: 37 }],
  [0.76, { a1: 149, b1: 168, y: 166.4, hx: 102.5, hy: 54, a0: -117, b0: -110 }],
  [0.94, { a1: 141, b1: 113, y: 167.6, hx: 105, hy: 56, a0: -112, b0: -115 }],
  [1.1, { a1: 147, b1: 160, x: 127.6, y: 167.2, hx: 104, hy: 55.4 }],
  [1.38, { a1: 135.6, b1: 130, x: 126.6, y: 169.6, hx: 111.4, hy: 58.6, a0: -114.6, b0: -112 }],
  [1.66, MARK],
], LATE);

const [chinA, chinB] = [SIT.a1, SIT.b1];

/** He drops onto the edge, lets a leg swing, rests his chin, sees who is there, and waves. */
export const sit = clip(SIT, [
  [0, { x: 112, y: 40, hx: 112, hy: -72, a0: -128, b0: -158, a1: 128, b1: 160, l1: 104, x2: 128, y2: 128, x3: 160, y3: 120, rx: 28, ry: 38.4 }],
  [0.14, { y: 72, hy: -42, x2: 130, y2: 162, x3: 170, y3: 150 }],
  [0.27, { l1: 112, x: 104, y: 176, hx: 110, hy: 58, a0: -138, b0: -160, a1: 140, b1: 160, x2: 138, y2: 262, x3: 186, y3: 238, rx: 28.4, ry: 38 }],
  [0.36, { y: 180, hx: 116, hy: 80, a0: -122, b0: -58, a1: 120, b1: 82, x2: 158, y2: 240, x3: 212, y3: 202, rx: 31, ry: 34.6 }],
  [0.58, { y: 175, hx: 109, hy: 59, a0: -133, b0: -47, a1: 114, b1: 110, x2: 146, y2: 246, x3: 206, y3: 212, rx: 28.6, ry: 37.6 }],
  [0.86, { y: 176, hx: 111, hy: 62, a0: SIT.a0, b0: SIT.b0, a1: 100, b1: 112, x2: 128, y2: 250, x3: 168, y3: 243, rx: 29, ry: 37 }],
  [1.16, { a1: 76, b1: 196, x2: 140, y2: 247, x3: 194, y3: 230 }],
  [1.4, { a1: chinA, b1: chinB, hx: 113, hy: 65, x2: 135, y2: 248, x3: 181, y3: 237 }],
  [1.62, { hx: 113, hy: 63, x2: 136, x3: 184, y3: 236 }],
  [1.86, { hx: 113, hy: 63, a1: chinA, b1: chinB, y: 176, a0: SIT.a0 }],
  [2.06, { hx: 103, hy: 53, y: 175, a1: chinA + 4, b1: chinB - 4 }],
  [2.2, { a1: 98, b1: 168, hx: 103, hy: 54 }],
  [2.44, { a1: 148, b1: 166, hx: 90, hy: 56, y: 174.6, a0: SIT.a0 - 5 }],
  [2.62, { a1: 138, b1: 106, hx: 93, hy: 57 }],
  [2.8, { a1: 147, b1: 164, hx: 90, hy: 56 }],
  [2.98, { a1: 138, b1: 112, hx: 93, hy: 57 }],
  [3.14, { a1: 142, b1: 158, hx: 92, hy: 57, y: 175 }],
  [3.42, { a1: 88, b1: 172, hx: 108, hy: 58, y: 176, a0: SIT.a0 }],
  [3.7, { a1: chinA, b1: chinB, hx: 113.5, hy: 65 }],
  [3.92, { hx: SIT.hx, hy: SIT.hy }],
], { b0: 0.04, b1: 0.03, hx: 0.04 });

/** What a figure does when asked, by the pose it rests in. */
const moves = new Map<Pose | Rig, Clip>([[WAVE, wave], [SIT, sit]]);

export function move(person: Element, rest: Pose | Rig) {
  const pose = moves.get(rest)!;
  return play(pose, (t) => draw(person, pose(t)));
}
