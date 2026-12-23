import type { Pnt } from '../mark/geometry';
import { PACE } from '../mark/poses';
import { OPEN, SKID } from './acts';
import { man } from './man';
import { flee, pose, type Act, type Fig, type Hand } from './pose';
import { FROM, HOME, road, STOP } from './road';

const NONE: Hand = { x: 0, z: 0, y: 0 };
const TICK = 1 / 90;
const BEAT = 6;
const FAST = 640;
export const LAST = 0.36;

export const REEL: { s: number; at: readonly Pnt[] }[] = [];
const mark = (act: Act, s: number) => {
  const { tips, rig } = pose(act, [NONE, NONE]);
  REEL.push({ s, at: ([[rig.hx, rig.hy], tips[0], [rig.x2, rig.y2]] as const).map(([x, y]) => road(x, y).slice(0, 2) as unknown as Pnt) });
};
for (let s = FROM + 60; s < STOP; s += FAST * TICK * (0.8 + 0.2 * Math.min(1, (STOP - s) / 150))) mark(flee(s, 1, 1), s);
for (let t = 0; t < SKID.long; t += TICK) mark(SKID(t), STOP + t);
for (let t = 0; t < LAST; t += TICK) mark(OPEN(t), STOP + SKID.long + t);

const FLAT = 7;
const soft = REEL.map(({ at }, n) => at.map((_, i): Pnt => {
  const list = REEL.slice(Math.max(0, n - FLAT), n + FLAT + 1).map((one) => one.at[i]);
  return [0, 1].map((k) => list.reduce((sum, p) => sum + p[k], 0) / list.length) as unknown as Pnt;
}));
REEL.forEach((one, n) => (one.at = soft[n]));

export const STAY: { fig: Fig; s: number; dim: number }[] = [];
for (let s = HOME - 150, edge = HOME - 84; s > FROM + 100 && STAY.length < 3; s -= 6) {
  const t = (s / PACE) % 0.5;
  const [x, , k] = road(s, 0);
  if ((t > 0.02 && t < 0.31) || x + 84 * k > edge) continue;
  STAY.push({ fig: pose({ ...flee(s, 1, 1), w0: 0, a0: 74, b0: 150 }, [NONE, NONE]), s, dim: 0 });
  edge = x - 96 * k;
}
STAY.forEach((one, i) => (one.dim = [0.42, 0.24, 0.12][i]));

export const curl = (list: readonly Pnt[]) => {
  let path = `M${list[0][0].toFixed(1)} ${list[0][1].toFixed(1)}`;
  for (let i = 1; i < list.length - 1; i++) {
    const [[x, y], [u, v]] = [list[i], list[i + 1]];
    path += `Q${x.toFixed(1)} ${y.toFixed(1)} ${((x + u) / 2).toFixed(1)} ${((y + v) / 2).toFixed(1)}`;
  }
  return path;
};

export function film(pen: CanvasRenderingContext2D, till: number, most: number) {
  let n = 0;
  while (n < REEL.length && REEL[n].s <= till) n++;
  for (const { fig, s, dim } of STAY.slice(0, most).reverse()) {
    const show = Math.min(1, Math.max(0, (till - s - 60) / 70));
    if (show > 0) man(pen, fig, null, dim * show);
  }
  if (n < 3) return;
  const past = REEL.slice(0, n);
  const [low, high] = [REEL[0].at[0][0], HOME];
  const ink = (a: number, b: number) => {
    const fill = pen.createLinearGradient(low, 0, high, 0);
    fill.addColorStop(0, `rgb(164 168 175 / ${a})`);
    fill.addColorStop(1, `rgb(164 168 175 / ${b})`);
    return fill;
  };
  pen.lineWidth = 0.9;
  pen.strokeStyle = ink(0.06, 0.4);
  pen.fillStyle = ink(0.1, 0.62);
  for (const i of [0, 1, 2]) {
    pen.stroke(new Path2D(curl(past.map(({ at }) => at[i]))));
    pen.beginPath();
    for (let k = 0; k < n; k += BEAT) {
      const [x, y] = past[k].at[i];
      pen.moveTo(x, y);
      pen.arc(x, y, 1.35, 0, 7);
    }
    pen.fill();
  }
}
