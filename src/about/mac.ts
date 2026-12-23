import type { Pnt } from '../mark/geometry';

export type Spot = { x: number; y: number; yaw: number; tilt: number; roll: number; lean: number; lid: number; size: number };
type Spat = readonly [number, number, number];
type Pen = CanvasRenderingContext2D;
type Face = (u: number, v: number) => Pnt;

export const WIDE = 312.6;
export const DEEP = 221.2;
const BASE = 11;
const LID = 4.4;
const CORN = 13;
const FAR = 760;
const RAD = Math.PI / 180;
const LAMP: Spat = [-0.46, 0.7, 0.55];
export const UNIT = 0.46;

const WELL = { x: 139, top: 13, low: 128 };
const PADS = { x: 65, top: 135, low: 214 };
const PITC = 19;
const CAPS = 16.4;

export const SCRN = { x: 151, top: 6.4, low: 9.5 };
export const TALL = DEEP - 3 - SCRN.top - SCRN.low;

const turn = ({ yaw, tilt, roll, lean }: Spot, [x, y, z]: Spat): Spat => {
  const [r, t, a] = [roll * RAD, tilt * RAD, yaw * RAD];
  [x, y] = [x * Math.cos(r) + y * Math.sin(r), y * Math.cos(r) - x * Math.sin(r)];
  [y, z] = [y * Math.cos(t) - z * Math.sin(t), y * Math.sin(t) + z * Math.cos(t)];
  [x, z] = [x * Math.cos(a) + z * Math.sin(a), z * Math.cos(a) - x * Math.sin(a)];
  const q = lean * RAD;
  return [x * Math.cos(q) + y * Math.sin(q), y * Math.cos(q) - x * Math.sin(q), z];
};

export const spot = (at: Spot, p: Spat): Pnt => {
  const [x, y, z] = turn(at, p);
  const s = (at.size * UNIT * FAR) / (FAR - z);
  return [at.x + x * s, at.y - y * s];
};

export const deck = (x: number, z: number, y = 0): Spat => [x, BASE + y, z - DEEP / 2];
export const leaf = ({ lid }: Spot, x: number, up: number, out = 0): Spat => {
  const [s, c] = [Math.sin(lid * RAD), Math.cos(lid * RAD)];
  const [u, v] = [up - 4, out];
  return [x, BASE + u * s + v * c, u * c - v * s - DEEP / 2 + 4];
};

const slab = (x: number, from: number, to: number, r: number, low = r, top = r, part = 5): Pnt[] =>
  ([[1, to, r, 0], [1, from, r, 1], [-1, from, low, 2], [-1, to, top, 3]] as const).flatMap(([side, end, q, k]) =>
    Array.from({ length: part + 1 }, (_, i): Pnt => {
      const a = ((k + i / part) * Math.PI) / 2;
      return [side * (x - q) + q * Math.sin(a), end + (end === to ? -q : q) + q * Math.cos(a)];
    }));

const FOOT = slab(WIDE / 2, 0, DEEP, CORN);
const SOLE = slab(WIDE / 2 - 9, 9, DEEP - 9, CORN);
const WAIS = slab(WIDE / 2 - 1.6, 1.6, DEEP - 1.6, CORN);
const COVE = slab(WIDE / 2, 0, DEEP, CORN);
const RIM = slab(WIDE / 2 - 1.1, 1.1, DEEP - 1.1, CORN - 1);
const HOLE = slab(WELL.x, WELL.top, WELL.low, 4, 4, 4, 3);
const TPAD = slab(PADS.x, PADS.top, PADS.low, 4.5, 4.5, 4.5, 3);
const GLAS = slab(SCRN.x, SCRN.low, SCRN.low + TALL, 7, 7, 7, 4);
const NOTC: Pnt[] = [[-21, 0], [-19, -1.4], [-18.4, -5.4], [-16, -7.2], [16, -7.2], [18.4, -5.4], [19, -1.4], [21, 0]].map(([x, y]) => [x, SCRN.low + TALL + y + 0.6]);

type Key = { x: number; z: number; w: number; h: number; sign: string };
const ROWS: readonly (readonly [string, number])[][] = [
  [['esc', 1.5], ...Array.from({ length: 12 }, (_, i) => [`F${i + 1}`, 1] as const), ['', 1]],
  [...'`1234567890-='].map((c) => [c, 1] as const).concat([['delete', 1.5]] as never),
  [['tab', 1.5] as const, ...[...'qwertyuiop[]\\'].map((c) => [c, 1] as const)],
  [['caps', 1.75] as const, ...[...'asdfghjkl;\''].map((c) => [c, 1] as const), ['return', 1.75] as const],
  [['shift', 2.25] as const, ...[...'zxcvbnm,./'].map((c) => [c, 1] as const), ['shift', 2.25] as const],
  [['fn', 1], ['ctrl', 1], ['opt', 1], ['cmd', 1.25], [' ', 5], ['cmd', 1.25], ['opt', 1], ['←', 1], ['↑', 1], ['→', 1]],
];

const KEYS: Key[] = ROWS.flatMap((row, r) => {
  let at = -7.25 * PITC;
  const mid = WELL.top + 1 + (r + 0.5) * 18.8;
  return row.flatMap(([sign, wide]): Key[] => {
    const w = wide * PITC - (PITC - CAPS);
    const x = at + (wide * PITC) / 2;
    at += wide * PITC;
    if (r < 5 || !'←↑→'.includes(sign) || sign === '') return [{ x, z: mid, w, h: CAPS, sign }];
    const half = CAPS / 2 - 0.5;
    const low = { x, z: mid + CAPS / 4 + 0.25, w, h: half, sign };
    return sign === '↑' ? [{ ...low, z: mid - CAPS / 4 - 0.25 }, { ...low, sign: '↓' }] : [low];
  });
});

const MARK: Record<string, string> = { '’': "'", '?': '/', '!': '1', ':': ';' };
export const find = (char: string, last = false) => {
  const sign = MARK[char] ?? char.toLowerCase();
  const same = (key: Key) => key.sign === sign;
  return last ? KEYS.findLastIndex(same) : KEYS.findIndex(same);
};
export const capt = (i: number): Pnt => [KEYS[i].x, KEYS[i].z];

const area = (list: Pnt[]) => list.reduce((sum, [x, y], i) => {
  const [u, v] = list[(i + 1) % list.length];
  return sum + x * v - u * y;
}, 0);

function hull(list: Pnt[]) {
  const sort = [...list].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (from: Pnt[]) => {
    const out: Pnt[] = [];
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
  return [...half(sort), ...half(sort.reverse())];
}

const ring = (pen: Pen | Path2D, list: Pnt[]) => {
  list.forEach(([x, y], i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y)));
  pen.closePath();
};

const lit = (at: Spot, face: Spat) => {
  const n = turn(at, face);
  return Math.max(0, n[0] * LAMP[0] + n[1] * LAMP[1] + n[2] * LAMP[2]);
};
const gray = (v: number, a = 1) => `rgb(${v | 0} ${(v + 1) | 0} ${(v + 3) | 0}${a < 1 ? ` / ${a}` : ''})`;
const tone = (at: Spot, face: Spat, base: number) => base * (0.5 + 0.62 * lit(at, face));

const ramp = (pen: Pen, a: Pnt, b: Pnt, list: readonly [number, string][]) => {
  const fill = pen.createLinearGradient(...a, ...b);
  for (const [at, col] of list) fill.addColorStop(at, col);
  return fill;
};

const cell = (pen: Path2D, on: Face, x: number, y: number, w: number, h: number, r: number) => {
  const [a, b, c, d] = [x - w / 2, x + w / 2, y - h / 2, y + h / 2];
  const p = (u: number, v: number) => on(u, v);
  pen.moveTo(...p(a + r, c));
  pen.lineTo(...p(b - r, c));
  pen.quadraticCurveTo(...p(b, c), ...p(b, c + r));
  pen.lineTo(...p(b, d - r));
  pen.quadraticCurveTo(...p(b, d), ...p(b - r, d));
  pen.lineTo(...p(a + r, d));
  pen.quadraticCurveTo(...p(a, d), ...p(a, d - r));
  pen.lineTo(...p(a, c + r));
  pen.quadraticCurveTo(...p(a, c), ...p(a + r, c));
  pen.closePath();
};

export const flat = (pen: Pen, on: Face, u: number, v: number) => {
  const [o, x, y] = [on(u, v), on(u + 1, v), on(u, v + 1)];
  pen.transform(x[0] - o[0], x[1] - o[1], y[0] - o[0], y[1] - o[1], o[0], o[1]);
};

export type Gear = { face: string; down: Map<number, number>; fine: boolean; hand: readonly Pnt[]; view: (pen: Pen, on: Face) => void };

export function mac(pen: Pen, at: Spot, { face: sans, down, fine, hand, view }: Gear) {
  const on = (y = 0) => (x: number, z: number) => spot(at, deck(x, z, y));
  const flap = (out = 0): Face => (x, up) => spot(at, leaf(at, x, up, out));
  const via = (list: Pnt[], to: Face) => list.map(([x, y]) => to(x, y));
  const fill = (list: Pnt[], look: string | CanvasGradient) => {
    pen.beginPath();
    ring(pen, list);
    pen.fillStyle = look;
    pen.fill();
  };
  const top = via(FOOT, on());
  const over = area(top) < 0;
  const [face, back] = [via(COVE, flap()), via(COVE, flap(LID))];
  const open = area(face) > 0;
  const ajar = at.lid > 1;
  pen.lineJoin = pen.lineCap = 'round';

  const rear = () => {
    const [s, c] = [Math.sin(at.lid * RAD), Math.cos(at.lid * RAD)];
    const edge = tone(at, [-0.55, 0.5, 0.4], 176);
    const [lo, hi] = [flap()(0, 0), flap()(0, DEEP)];
    fill(hull([...face, ...back]), ramp(pen, lo, hi, [[0, gray(edge * 0.55)], [0.8, gray(edge * 0.86)], [1, gray(Math.min(244, edge * 1.12))]]));
    if (open) {
      fill(via(RIM, flap()), '#060708');
      const on = flap();
      pen.save();
      pen.beginPath();
      ring(pen, via(GLAS, on));
      pen.fillStyle = '#0d0e10';
      pen.fill();
      pen.clip();
      view(pen, (x, y) => on(x - SCRN.x, SCRN.low + TALL - y));
      pen.restore();
      fill(via(NOTC, on), '#060708');
      const eye = new Path2D();
      cell(eye, on, 0, SCRN.low + TALL - 3.2, 2.8, 2.8, 1.4);
      pen.fillStyle = '#1b1e24';
      pen.fill(eye);
    } else {
      const t = tone(at, [0, c, -s], 158);
      const [a, b] = [flap(LID)(-WIDE / 2, DEEP), flap(LID)(WIDE / 2, 0)];
      fill(back, ramp(pen, a, b, [[0, gray(Math.min(236, t * 1.1))], [0.55, gray(t * 0.96)], [1, gray(t * 0.82)]]));
      pen.beginPath();
      ring(pen, via(RIM, flap(LID)));
      pen.strokeStyle = ramp(pen, a, b, [[0, 'rgb(255 255 255 / 0.5)'], [0.5, 'rgb(255 255 255 / 0.08)'], [1, 'rgb(255 255 255 / 0)']]);
      pen.lineWidth = 0.7;
      pen.stroke();
    }
  };

  const body = () => {
    const low = [...via(WAIS, on(-6)), ...via(SOLE, on(-BASE))];
    const side = tone(at, [-0.35, -0.12, 0.92], 188);
    const [a, b] = [on()(-WIDE / 2, DEEP), on()(WIDE / 2, DEEP)];
    fill(hull([...top, ...low]), ramp(pen, a, b, [[0, gray(side * 1.12)], [0.6, gray(side * 0.86)], [1, gray(side * 0.62)]]));
    if (!over) return;
    const t = tone(at, [0, 1, 0], 128);
    const [c, d] = [on()(-WIDE / 2, DEEP / 2), on()(WIDE / 2, DEEP / 2)];
    fill(top, ramp(pen, c, d, [[0, gray(t * 1.1)], [1, gray(t * 0.84)]]));
    pen.beginPath();
    ring(pen, via(RIM, on()));
    pen.strokeStyle = ramp(pen, on()(-WIDE / 2, DEEP), on()(WIDE / 2, 0), [[0, 'rgb(255 255 255 / 0.55)'], [0.45, 'rgb(255 255 255 / 0.14)'], [1, 'rgb(255 255 255 / 0)']]);
    pen.lineWidth = 0.55;
    pen.stroke();
    if (!ajar) return;

    const bar = new Path2D();
    cell(bar, on(), 0, 4.4, 252, 6.4, 3);
    pen.fillStyle = '#0a0b0c';
    pen.fill(bar);

    pen.strokeStyle = gray(t * 0.42);
    pen.lineWidth = 0.55 * UNIT * 2;
    pen.setLineDash([0.01, 0.95]);
    pen.beginPath();
    for (const side of [-1, 1]) for (let i = 0; i < 5; i++) {
      const x = side * (WELL.x + 3.6 + i * 2.5);
      pen.moveTo(...on()(x, WELL.top + 2 + (i % 2)));
      pen.lineTo(...on()(x, WELL.low - 2));
    }
    pen.stroke();
    pen.setLineDash([]);

    const well = via(HOLE, on());
    fill(well, '#08090a');
    pen.beginPath();
    ring(pen, well);
    pen.strokeStyle = 'rgb(0 0 0 / 0.45)';
    pen.lineWidth = 0.5;
    pen.stroke();

    const pad = via(TPAD, on());
    fill(pad, ramp(pen, on()(-PADS.x, PADS.low), on()(PADS.x, PADS.top), [[0, gray(t * 1.05)], [1, gray(t * 0.92)]]));
    pen.beginPath();
    ring(pen, pad);
    pen.strokeStyle = gray(t * 0.62);
    pen.lineWidth = 0.45;
    pen.stroke();

    const caps = new Path2D();
    const wall = new Path2D();
    KEYS.forEach(({ x, z, w, h }, i) => {
      if (down.has(i)) return;
      cell(wall, on(0.2), x, z + 0.9, w, h, 2.6);
      cell(caps, on(1.6), x, z, w, h, 2.6);
    });
    pen.fillStyle = '#111214';
    pen.fill(wall);
    pen.fillStyle = ramp(pen, on()(-WELL.x, WELL.low), on()(WELL.x, WELL.top), [[0, '#303237'], [1, '#212226']]);
    pen.fill(caps);
    for (const [i, v] of down) {
      const { x, z, w, h } = KEYS[i];
      const cap = new Path2D();
      cell(cap, on(1.6 - 2.2 * v), x, z + 0.6 * v, w - v, h - v, 2.6);
      pen.fillStyle = gray(38 + 190 * v);
      pen.fill(cap);
    }
    if (fine) KEYS.forEach(({ x, z, w, sign }, i) => {
      if (!sign || sign === ' ') return;
      const v = down.get(i) ?? 0;
      pen.save();
      flat(pen, on(1.6 - 2.2 * v), x, z);
      const word = sign.length > 1;
      pen.fillStyle = v > 0.4 ? '#0b0c0d' : '#a4a8af';
      pen.font = `500 ${word ? 4.2 : 7.4}px ${sans}`;
      pen.textAlign = 'center';
      pen.fillText(word ? sign : sign.toUpperCase(), 0, word ? 1.5 : 2.6, w - 2);
      pen.restore();
    });

    pen.save();
    pen.beginPath();
    ring(pen, top);
    pen.clip();
    for (const [x, y] of hand) {
      const dark = pen.createRadialGradient(x + 5, y + 6, 2, x + 5, y + 6, 21);
      dark.addColorStop(0, 'rgb(0 0 0 / 0.62)');
      dark.addColorStop(0.5, 'rgb(0 0 0 / 0.36)');
      dark.addColorStop(1, 'rgb(0 0 0 / 0)');
      pen.fillStyle = dark;
      pen.fillRect(x - 24, y - 24, 54, 54);
    }
    pen.restore();
  };

  if (at.lid > 90 || over) {
    if (at.lid < 90) {
      body();
      rear();
    } else {
      rear();
      body();
    }
  } else {
    rear();
    body();
  }
}

export function rind(at: Spot) {
  const line = (list: Pnt[]) => `M${list.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`;
  const top = COVE.map(([x, up]) => spot(at, leaf(at, x, up, LID)));
  const low = SOLE.map(([x, z]) => spot(at, deck(x, z, -BASE)));
  return { side: line(hull([...top, ...low])), face: line(top) };
}
