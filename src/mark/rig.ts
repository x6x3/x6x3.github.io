import type { Pnt, Pose } from './geometry';

type Arm = 0 | 1;
type Leg = 2 | 3;

export type Rig = Record<'x' | 'y' | 'hx' | 'hy' | 'rx' | 'ry' | 'soft' | `${'a' | 'b' | 'l'}${Arm}` | `${'x' | 'y' | 'l' | 'k'}${Leg}`, number>;
export type Chan = keyof Rig;

const RAD = Math.PI / 180;
const ARMS = [0, 1] as const;
const LEGS = [2, 3] as const;
export const ELB = 0.85;
const KNEE = 0.5;

export const ang = (a: Pnt, b: Pnt) => Math.atan2(b[0] - a[0], b[1] - a[1]) / RAD;
const rch = (a: Pnt, b: Pnt) => Math.hypot(b[0] - a[0], b[1] - a[1]);

const trnd = (u: number, soft: number) => {
  const t = Math.min(1, Math.max(0, (u - 0.5) / soft + 0.5));
  return t * t * (3 - 2 * t);
};

function crd(bend: number, soft: number) {
  let sum = 0;
  for (let i = 0; i <= 16; i++) sum += Math.cos(bend * RAD * (trnd(i / 16, soft) - 0.5)) * (i % 16 ? (i % 2 ? 4 : 2) : 1);
  return sum / 48;
}

function fold(shr: number, soft: number) {
  let [low, high] = [0, 270];
  if (shr >= 1) return 0;
  for (let i = 0; i < 18; i++) {
    const mid = (low + high) / 2;
    if (crd(mid, soft) > shr) low = mid;
    else high = mid;
  }
  return low;
}

export function hold(from: Pnt, to: Pnt, len: number, side = 1, soft = ELB) {
  const bend = fold(rch(from, to) / len, soft) * side;
  const at = ang(from, to);
  return [at - bend / 2, at + bend / 2] as const;
}

export function bow(from: Pnt, to: Pnt, len: number, side: number, soft: number) {
  const far = rch(from, to);
  const bend = Math.min(140, fold(far / len, soft)) * side;
  const at = ang(from, to);
  return [at - bend / 2, at + bend / 2, far / crd(bend, soft)] as const;
}

export function flex({ hub, head, limb }: Pose): Rig {
  const rig = { x: hub[0], y: hub[1], hx: head.at[0], hy: head.at[1], rx: head.rx, ry: head.ry, soft: ELB } as Rig;
  for (const i of ARMS) {
    const [jnt, tip] = limb[i];
    const turn = i ? 360 : -360;
    rig[`a${i}`] = (ang(hub, jnt) + turn) % 360;
    rig[`b${i}`] = (ang(jnt, tip) + turn) % 360;
    rig[`l${i}`] = rch(hub, jnt) + rch(jnt, tip);
  }
  for (const i of LEGS) {
    const [jnt, tip] = limb[i];
    [rig[`x${i}`], rig[`y${i}`]] = tip;
    rig[`l${i}`] = rch(hub, jnt) + rch(jnt, tip);
    rig[`k${i}`] = i === 2 ? -1 : 1;
  }
  return rig;
}

const n = (v: number) => +v.toFixed(2);

export type Line = Pnt[];

function crv(x: number, y: number, a: number, b: number, len: number, soft: number): Line {
  if (Math.abs(a - b) < 0.3) return [[x, y], [x + len * Math.sin(a * RAD), y + len * Math.cos(a * RAD)]];
  const way = (u: number) => (a + (b - a) * trnd(u, soft)) * RAD;
  const prts = 6;
  const long = len / prts;
  const list: Line = [[x, y]];
  for (let i = 0; i < prts; i++) {
    const [from, mid, to] = [way(i / prts), way((i + 0.5) / prts), way((i + 1) / prts)];
    const one: Pnt = [x + (Math.sin(from) * long) / 3, y + (Math.cos(from) * long) / 3];
    x += (long * (Math.sin(from) + 4 * Math.sin(mid) + Math.sin(to))) / 6;
    y += (long * (Math.cos(from) + 4 * Math.cos(mid) + Math.cos(to))) / 6;
    list.push(one, [x - (Math.sin(to) * long) / 3, y - (Math.cos(to) * long) / 3], [x, y]);
  }
  return list;
}

export function lmbs(rig: Rig): Line[] {
  const { x, y } = rig;
  const arms = ARMS.map((i) => crv(x, y, rig[`a${i}`], rig[`b${i}`], rig[`l${i}`], rig.soft));
  const legs = LEGS.map((i) => {
    const foot: Pnt = [rig[`x${i}`], rig[`y${i}`]];
    const far = rch([x, y], foot);
    const bend = fold(far / rig[`l${i}`], KNEE) * rig[`k${i}`];
    const at = ang([x, y], foot);
    return crv(x, y, at + bend / 2, at - bend / 2, far / crd(bend, KNEE), KNEE);
  });
  return [...arms, ...legs];
}

export const path = (line: Line) => {
  const text = line.map(([x, y]) => `${n(x)} ${n(y)}`);
  if (text.length === 2) return `M${text[0]}L${text[1]}`;
  return `M${text[0]}${text.slice(1).map((one, i) => (i % 3 ? ` ${one}` : `C${one}`)).join('')}`;
};

export const otln = (pose: Pose | Rig) => lmbs('hub' in pose ? flex(pose) : pose).map(path).join('');

export function hand(rig: Rig, i: Arm): Pnt {
  const [a, b, len] = [rig[`a${i}`], rig[`b${i}`], rig[`l${i}`]];
  const far = len * crd(b - a, rig.soft);
  const at = ((a + b) / 2) * RAD;
  return [rig.x + far * Math.sin(at), rig.y + far * Math.cos(at)];
}

export const mix = (a: Rig, b: Rig, t: number) =>
  Object.fromEntries((Object.keys(a) as Chan[]).map((key) => [key, a[key] + (b[key] - a[key]) * t])) as Rig;

export function plc(rig: Rig, dx: number, way = 1): Rig {
  const out = { ...rig };
  for (const key of ['x', 'hx', 'x2', 'x3'] as const) out[key] = rig.x + (rig[key] - rig.x) * way + dx;
  if (way > 0) return out;
  for (const key of ['a0', 'b0', 'a1', 'b1', 'k2', 'k3'] as const) out[key] = -rig[key];
  return out;
}

export function draw(prsn: Element, rig: Rig) {
  const [head, body] = prsn.children;
  for (const [key, val] of Object.entries({ cx: rig.hx, cy: rig.hy, rx: rig.rx, ry: rig.ry })) head.setAttribute(key, val.toFixed(2));
  body.setAttribute('d', otln(rig));
}
