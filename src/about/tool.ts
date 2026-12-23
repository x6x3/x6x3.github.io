import type { Point } from '../mark/geometry';

export type Spot = { x: number; y: number; yaw: number; tilt: number; roll: number; lid: number };
type Spat = readonly [number, number, number];

export const WIDE = 108;
export const DEEP = 68;
const BASE = 8;
const LID = 5;
const FAR = 460;
const RAD = Math.PI / 180;
const LAMP: Spat = [-0.42, 0.66, 0.62];
const CELL = 11.2;

const turn = ({ yaw, tilt, roll }: Spot, [x, y, z]: Spat): Spat => {
  const [r, t, a] = [roll * RAD, tilt * RAD, yaw * RAD];
  [x, y] = [x * Math.cos(r) + y * Math.sin(r), y * Math.cos(r) - x * Math.sin(r)];
  [y, z] = [y * Math.cos(t) - z * Math.sin(t), y * Math.sin(t) + z * Math.cos(t)];
  return [x * Math.cos(a) + z * Math.sin(a), y, z * Math.cos(a) - x * Math.sin(a)];
};

export const spot = (at: Spot, p: Spat): Point => {
  const [x, y, z] = turn(at, p);
  const s = FAR / (FAR - z);
  return [at.x + x * s, at.y - y * s];
};

export const leaf = ({ lid }: Spot, x: number, up: number, out = 0): Spat => {
  const [s, c] = [Math.sin(lid * RAD), Math.cos(lid * RAD)];
  return [x, BASE + up * s + out * c, up * c - out * s - DEEP / 2];
};

const slab = (wide: number, from: number, to: number, near: number, far: number): Point[] =>
  ([[1, to, far, 0], [1, from, near, 1], [-1, from, near, 2], [-1, to, far, 3]] as const).flatMap(([side, end, r, k]) =>
    Array.from({ length: 6 }, (_, i): Point => {
      const a = ((k + i / 5) * Math.PI) / 2;
      return [side * (wide - r) + r * Math.sin(a), end + (end === to ? -r : r) + r * Math.cos(a)];
    }));

const FOOT = slab(WIDE / 2, -DEEP / 2, DEEP / 2, 4, 13);
const COVE = slab(WIDE / 2, 0, DEEP, 4, 13);
const PANE = slab(WIDE / 2 - 5, 6, DEEP - 5, 5, 8.5);

const text = (list: Point[]) => list.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
const ring = (list: Point[]) => `${text(list)}Z`;
const area = (list: Point[]) => list.reduce((sum, [x, y], i) => {
  const [u, v] = list[(i + 1) % list.length];
  return sum + x * v - u * y;
}, 0);

function hull(list: Point[]) {
  const all = [...list].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (from: Point[]) => {
    const out: Point[] = [];
    for (const p of from) {
      while (out.length > 1) {
        const [a, b] = [out[out.length - 2], out[out.length - 1]];
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
        out.pop();
      }
      out.push(p);
    }
    return out.slice(0, -1);
  };
  return [...half(all), ...half(all.reverse())];
}

const gray = (at: Spot, face: Spat, tone: number) => {
  const n = turn(at, face);
  const lit = Math.max(0, n[0] * LAMP[0] + n[1] * LAMP[1] + n[2] * LAMP[2]);
  const v = Math.round(Math.min(236, tone * (0.62 + 0.5 * lit)));
  return `rgb(${v} ${v + 1} ${v + 3})`;
};

const quad = (x: number, y: number, w: number, h: number): Point[] => [[x - w, y - h], [x + w, y - h], [x + w, y + h], [x - w, y + h]];
const NULL = Array.from({ length: 14 }, (_, i): Point => [3.1 * Math.cos((i * Math.PI) / 7), 5.4 * Math.sin((i * Math.PI) / 7)]);
const ONE: Point[] = [[-2.8, 3.1], [0.4, 5.4], [0.4, -5.4]];

export type Read = { bits: string; seen: number };

export function tool(at: Spot, { bits, seen }: Read) {
  const deck = (list: readonly Point[], y = BASE) => list.map(([x, z]) => spot(at, [x, y, z]));
  const flap = (list: readonly Point[], out = 0) => list.map(([x, up]) => spot(at, leaf(at, x, up, out)));
  const [top, low] = [deck(FOOT), deck(FOOT, 0)];
  const [face, back] = [flap(COVE), flap(COVE, LID)];
  const open = area(face) > 0;
  const s = Math.sin(at.lid * RAD);
  const c = Math.cos(at.lid * RAD);
  const keys = ['', ''];
  const lit = ['', ''];
  [...bits].forEach((bit, i) => {
    const x = (i - 3.5) * CELL;
    keys[+(bit === '1' && i < seen)] += ring(deck(quad(x, -14, 4.2, 6)));
    if (!open) return;
    const sign = flap((bit === '1' ? ONE : NULL).map(([u, v]): Point => [x + u, 15 + v]));
    lit[+(i < seen)] += bit === '1' ? text(sign) : ring(sign);
  });
  const o = spot(at, leaf(at, 0, 32));
  const u = spot(at, leaf(at, 1, 32));
  const v = spot(at, leaf(at, 0, 31));
  return {
    list: [
      { d: ring(hull([...top, ...low])), fill: gray(at, [-0.5, -0.1, 0.86], 176) },
      { d: ring(top), fill: gray(at, [0, 1, 0], 62) },
      { d: at.lid > 12 ? keys[0] : '', fill: '#202226' },
      { d: at.lid > 12 ? keys[1] : '', fill: '#d6d8dc' },
      { d: ring(hull([...face, ...back])), fill: gray(at, open ? [-0.3, 0.8, 0.5] : [0, s, c], open ? 205 : 176) },
      { d: ring(open ? face : back), fill: open ? gray(at, [0, -c, s], 50) : gray(at, [0, c, -s], 182) },
      { d: open ? ring(flap(PANE)) : '', fill: '#0c0d0f' },
      { d: lit[0], stroke: '#6b6f77' },
      { d: lit[1], stroke: '#f3f4f5' },
    ],
    sign: open ? `matrix(${[u[0] - o[0], u[1] - o[1], v[0] - o[0], v[1] - o[1], ...o].map((n) => n.toFixed(3)).join(' ')})` : null,
  };
}
