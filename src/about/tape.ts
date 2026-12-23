import type { Pnt } from '../mark/geometry';
import type { Glyf } from './tile';

type Pen = CanvasRenderingContext2D;
export type Gate = { x: number; y: number; dx: number; dy: number; cell: number };
export type Font = { sans: string; size: number; line: number };

const clip = (n: number) => Math.min(1, Math.max(0, n));
const soft = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const cube = (a: Pnt, b: Pnt, c: Pnt, d: Pnt, t: number): Pnt => {
  const w = 1 - t;
  const [p, q, r, s] = [w * w * w, 3 * w * w * t, 3 * w * t * t, t * t * t];
  return [a[0] * p + b[0] * q + c[0] * r + d[0] * s, a[1] * p + b[1] * q + c[1] * r + d[1] * s];
};

const road = (from: Pnt, { x, y, dx, dy }: Gate, line: number, deep: number) => {
  const far = Math.hypot(x - from[0], y - from[1]);
  const out = Math.min(150, far * 0.45);
  return [from, [from[0] + dx * 6, from[1] + line * deep], [x + dx * out, y + dy * out + line * 0.7 * Math.abs(dx)], [x, y]] as const;
};

export const step = (t: number, j: number, n: number, lag: number) => clip(t * (1 + lag * (n - 1)) - lag * j);
export const slow = (from: Glyf, { x, y }: Gate, { size }: Font) => Math.min(0.04, (size * 0.27) / Math.max(120, Math.hypot(from.x - x, from.mid - y)));

type Col = { p: number; at: Pnt; u: Pnt; v: Pnt; cos: number; open: number; size: number };

function cols(list: readonly Glyf[], gate: Gate, { size, line }: Font, t: number, back: boolean, lag: number): Col[] {
  const n = list.length;
  return list.map((one, j) => {
    const p = step(t, back ? n - 1 - j : j, n, lag);
    const q = back ? 1 - soft(p) : soft(p);
    const from: Pnt = back ? [one.x, one.mid] : [one.home, one.mid];
    const [a, b, c, d] = road(from, gate, line, back ? 2.1 : 2.9);
    const at = cube(a, b, c, d, q);
    const e = 0.012;
    const [f, g] = [cube(a, b, c, d, Math.max(0, q - e)), cube(a, b, c, d, Math.min(1, q + e))];
    let turn = Math.atan2(f[1] - g[1], f[0] - g[0]);
    if (gate.dx < 0.5) turn = Math.atan2(Math.sin(turn), Math.abs(Math.cos(turn)) + 0.6);
    const free = soft(clip(q * (back ? 2.6 : 4)));
    turn *= free * (0.92 - 0.3 * soft(clip((q - 0.7) / 0.3)));
    const wave = Math.sin(q * 7.2 - j * 0.2) * 1.02 * Math.sin(Math.PI * clip(q * 1.06)) ;
    const [cos, sin] = [Math.cos(wave), Math.sin(wave)];
    const near = 1 + 0.16 * Math.sin(Math.PI * q);
    const [x, y] = [Math.cos(turn), Math.sin(turn)];
    const sway = sin * size * 0.42;
    return { p, at: [at[0] - y * sway, at[1] + x * sway], u: [x, y], v: [-y, x], cos, open: free, size: near * lerp(1, gate.cell / size, soft(clip((q - 0.12) / 0.88))) };
  });
}

export function tape(pen: Pen, list: readonly Glyf[], gate: Gate, font: Font, t: number, back: boolean, lag: number, fade = 1) {
  const all = cols(list, gate, font, t, back, lag);
  const live = (c: Col) => (back ? c.p > 0 && c.p < 1 : c.p < 1);
  const { size } = font;
  pen.save();
  pen.globalAlpha = fade;
  pen.lineCap = pen.lineJoin = 'round';
  const half = (c: Col) => (back ? size * 0.62 : size * 0.31 * 0.62 * 8 * 0.78 * lerp(0.13, 1, c.open)) * c.size;
  for (let j = 1; j < all.length; j++) {
    const [a, b] = [all[j - 1], all[j]];
    if (!live(a) || !live(b)) continue;
    const show = Math.min(a.open, b.open);
    if (show < 0.05) continue;
    const [g, h] = [half(a) + 2.4 * a.size, half(b) + 2.4 * b.size];
    const over = (j === 1 ? 1 : 0.5) * 4 * a.size;
    const tail = (j === all.length - 1 ? 1 : 0.02) * 4 * b.size;
    pen.beginPath();
    pen.moveTo(a.at[0] - a.u[0] * over - a.v[0] * g * a.cos, a.at[1] - a.u[1] * over - a.v[1] * g * a.cos);
    pen.lineTo(b.at[0] + b.u[0] * tail - b.v[0] * h * b.cos, b.at[1] + b.u[1] * tail - b.v[1] * h * b.cos);
    pen.lineTo(b.at[0] + b.u[0] * tail + b.v[0] * h * b.cos, b.at[1] + b.u[1] * tail + b.v[1] * h * b.cos);
    pen.lineTo(a.at[0] - a.u[0] * over + a.v[0] * g * a.cos, a.at[1] - a.u[1] * over + a.v[1] * g * a.cos);
    pen.closePath();
    const lit = 20 + 26 * (0.5 + 0.5 * Math.sin((a.cos - 0.4) * 1.6 + a.u[1]));
    pen.fillStyle = `rgb(${lit | 0} ${(lit + 1) | 0} ${(lit + 3) | 0} / ${show.toFixed(3)})`;
    pen.fill();
    pen.lineWidth = 0.8;
    pen.strokeStyle = `rgb(243 244 245 / ${(0.2 * show).toFixed(3)})`;
    pen.beginPath();
    for (const side of [-1, 1]) {
      pen.moveTo(a.at[0] - a.u[0] * over + side * a.v[0] * g * a.cos, a.at[1] - a.u[1] * over + side * a.v[1] * g * a.cos);
      pen.lineTo(b.at[0] + b.u[0] * tail + side * b.v[0] * h * b.cos, b.at[1] + b.u[1] * tail + side * b.v[1] * h * b.cos);
    }
    pen.stroke();
  }
  if (back) {
    pen.font = font.sans;
    pen.textAlign = 'center';
    all.forEach((c, j) => {
      if (!live(c)) return;
      const lit = lerp(197, 243, c.open);
      pen.save();
      pen.transform(c.u[0] * c.size, c.u[1] * c.size, c.v[0] * c.size * c.cos, c.v[1] * c.size * c.cos, ...c.at);
      pen.fillStyle = `rgb(${lit | 0} ${(lit + 1) | 0} ${(lit + 3) | 0})`;
      pen.fillText(list[j].char, 0, size * 0.35);
      pen.restore();
    });
  } else {
    const nibs = [new Path2D(), new Path2D()];
    all.forEach((c, j) => {
      if (!live(c)) return;
      const { bits, one } = list[j];
      const w = size * 0.62 * 0.27 * c.size * lerp(1, 0.8, c.open);
      const h = size * 0.62 * 0.36 * c.size * c.cos * lerp(1, 0.52, c.open);
      const gap = half(c) * c.cos / 4;
      const main = bits.indexOf(one);
      [...bits].forEach((bit, k) => {
        const grow = k === main ? 1 : soft(clip(c.open * 1.6 - 0.5));
        if (grow < 0.05) return;
        const off = (k - 3.5) * gap * c.open;
        const [x, y] = [c.at[0] + c.v[0] * off, c.at[1] + c.v[1] * off];
        const put = (a: number, b: number): Pnt => [x + (c.u[0] * a * w + c.v[0] * b * h) * grow, y + (c.u[1] * a * w + c.v[1] * b * h) * grow];
        const path = nibs[+(bit === '1')];
        if (bit === '1') {
          path.moveTo(...put(-0.5, -0.62));
          path.lineTo(...put(0.12, -1));
          path.lineTo(...put(0.12, 1));
          return;
        }
        path.moveTo(...put(0, -1));
        path.bezierCurveTo(...put(1, -1), ...put(1, 1), ...put(0, 1));
        path.bezierCurveTo(...put(-1, 1), ...put(-1, -1), ...put(0, -1));
      });
    });
    pen.lineWidth = Math.max(0.7, size * 0.052);
    pen.strokeStyle = '#a4a8af';
    pen.stroke(nibs[0]);
    pen.strokeStyle = '#f3f4f5';
    pen.stroke(nibs[1]);
  }
  pen.restore();
  const mid = all[all.length >> 1];
  return { x: mid.at[0], y: mid.at[1], r: Math.max(size * 1.1, (list.length * size * 0.3 + size) * mid.size * 0.6) * mid.open };
}
