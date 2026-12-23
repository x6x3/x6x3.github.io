import type { Pnt } from '../mark/geometry';
import { PACE } from '../mark/poses';

export const STOP = 3.5 * PACE;
export const HOME = STOP + 84;
export const FROM = -0.1 * PACE;
const LONG = 440;
const BEND = 0.36;
const FAR = 330;
const SKY = -56;
const SIDE = HOME + 96;
const CELL = 4;

const list: Pnt[] = [[HOME, 0]];
for (let s = HOME - CELL; s > FROM - 160; s -= CELL) {
  const t = Math.min(1, (HOME - s) / LONG);
  const way = BEND * t * t * (3 - 2 * t);
  const [x, z] = list[list.length - 1];
  list.push([x - CELL * Math.cos(way), z + CELL * Math.sin(way)]);
}

export function road(s: number, y: number): readonly [x: number, y: number, k: number] {
  if (s >= HOME) return [s, y, 1];
  const at = (HOME - s) / CELL;
  const i = Math.min(list.length - 2, at | 0);
  const [a, b] = [list[i], list[i + 1]];
  const u = at - i;
  const k = FAR / (FAR + a[1] + (b[1] - a[1]) * u);
  return [SIDE + (a[0] + (b[0] - a[0]) * u - SIDE) * k, SKY + (y - SKY) * k, k];
}
