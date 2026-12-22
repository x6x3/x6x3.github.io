import type { Point, Pose } from './geometry';

type Arm = 0 | 1;
type Leg = 2 | 3;

/**
 * A pose as numbers that can be tweened. An arm is the way it leaves the hub, the way its hand points and its length,
 * so it swings. A leg is where its foot stands, its length and the side its knee is on, so the foot stays where it is
 * put and the knee gives. A knee between the sides points at whoever is looking.
 */
export type Rig = Record<'x' | 'y' | 'hx' | 'hy' | 'rx' | 'ry' | `${'a' | 'b' | 'l'}${Arm}` | `${'x' | 'y' | 'l' | 'k'}${Leg}`, number>;
export type Channel = keyof Rig;

const RAD = Math.PI / 180;
const ARMS = [0, 1] as const;
const LEGS = [2, 3] as const;
/** The share of a limb that takes part in its bend. */
const ELBOW = 0.85;
const KNEE = 0.5;

/** Degrees, 0 pointing down, 90 forward, 180 up. */
export const angle = (a: Point, b: Point) => Math.atan2(b[0] - a[0], b[1] - a[1]) / RAD;
const reach = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** How much of a bend has happened after `u` of the limb. */
const turned = (u: number, soft: number) => {
  const t = Math.min(1, Math.max(0, (u - 0.5) / soft + 0.5));
  return t * t * (3 - 2 * t);
};

/** From one end to the other of a limb of length 1 that turns by `bend` degrees. */
function chord(bend: number, soft: number) {
  let sum = 0;
  for (let i = 0; i <= 16; i++) sum += Math.cos(bend * RAD * (turned(i / 16, soft) - 0.5)) * (i % 16 ? (i % 2 ? 4 : 2) : 1);
  return sum / 48;
}

/** The bend that brings the ends of a limb this close together, as a share of its length. */
function fold(share: number, soft: number) {
  let [low, high] = [0, 270];
  if (share >= 1) return 0;
  for (let i = 0; i < 18; i++) {
    const middle = (low + high) / 2;
    if (chord(middle, soft) > share) low = middle;
    else high = middle;
  }
  return low;
}

/** The two angles of an arm whose hand is on a point. A positive side bends the elbow down or back. */
export function hold(from: Point, to: Point, length: number, side = 1) {
  const bend = fold(reach(from, to) / length, ELBOW) * side;
  const at = angle(from, to);
  return [at - bend / 2, at + bend / 2] as const;
}

export function flex({ hub, head, limbs }: Pose): Rig {
  const rig = { x: hub[0], y: hub[1], hx: head.at[0], hy: head.at[1], rx: head.rx, ry: head.ry } as Rig;
  for (const i of ARMS) {
    const [joint, tip] = limbs[i];
    // The left arm counts down from 0 and the right one up, so neither jumps where the circle closes.
    const turn = i ? 360 : -360;
    rig[`a${i}`] = (angle(hub, joint) + turn) % 360;
    rig[`b${i}`] = (angle(joint, tip) + turn) % 360;
    rig[`l${i}`] = reach(hub, joint) + reach(joint, tip);
  }
  for (const i of LEGS) {
    const [joint, tip] = limbs[i];
    [rig[`x${i}`], rig[`y${i}`]] = tip;
    rig[`l${i}`] = reach(hub, joint) + reach(joint, tip);
    rig[`k${i}`] = i === 2 ? -1 : 1;
  }
  return rig;
}

const n = (v: number) => +v.toFixed(2);

/** A limb of constant length whose direction turns smoothly from one angle to the other. */
function curve(x: number, y: number, a: number, b: number, length: number, soft: number) {
  if (Math.abs(a - b) < 0.3) return `L${n(x + length * Math.sin(a * RAD))} ${n(y + length * Math.cos(a * RAD))}`;
  const way = (u: number) => (a + (b - a) * turned(u, soft)) * RAD;
  const parts = 6;
  const long = length / parts;
  let path = '';
  for (let i = 0; i < parts; i++) {
    const [from, middle, to] = [way(i / parts), way((i + 0.5) / parts), way((i + 1) / parts)];
    const [x1, y1] = [x + (Math.sin(from) * long) / 3, y + (Math.cos(from) * long) / 3];
    x += (long * (Math.sin(from) + 4 * Math.sin(middle) + Math.sin(to))) / 6;
    y += (long * (Math.cos(from) + 4 * Math.cos(middle) + Math.cos(to))) / 6;
    path += `C${n(x1)} ${n(y1)} ${n(x - (Math.sin(to) * long) / 3)} ${n(y - (Math.cos(to) * long) / 3)} ${n(x)} ${n(y)}`;
  }
  return path;
}

/** The body of a figure as one path, four limbs out of one hub. */
export function outline(pose: Pose | Rig) {
  const rig = 'hub' in pose ? flex(pose) : pose;
  const { x, y } = rig;
  const hub = `M${n(x)} ${n(y)}`;
  const arms = ARMS.map((i) => curve(x, y, rig[`a${i}`], rig[`b${i}`], rig[`l${i}`], ELBOW));
  const legs = LEGS.map((i) => {
    const foot: Point = [rig[`x${i}`], rig[`y${i}`]];
    const far = reach([x, y], foot);
    const bend = fold(far / rig[`l${i}`], KNEE) * rig[`k${i}`];
    const at = angle([x, y], foot);
    return curve(x, y, at + bend / 2, at - bend / 2, far / chord(bend, KNEE), KNEE);
  });
  return [...arms, ...legs].map((limb) => hub + limb).join('');
}

/** Where a hand is. */
export function hand(rig: Rig, i: Arm): Point {
  const [a, b, length] = [rig[`a${i}`], rig[`b${i}`], rig[`l${i}`]];
  const far = length * chord(b - a, ELBOW);
  const at = ((a + b) / 2) * RAD;
  return [rig.x + far * Math.sin(at), rig.y + far * Math.cos(at)];
}

export const mix = (a: Rig, b: Rig, t: number) =>
  Object.fromEntries((Object.keys(a) as Channel[]).map((key) => [key, a[key] + (b[key] - a[key]) * t])) as Rig;

/** Elsewhere on the ground, and facing the other way when `way` is -1. The arm that was behind him is then in front. */
export function place(rig: Rig, dx: number, way = 1): Rig {
  const out = { ...rig };
  for (const key of ['x', 'hx', 'x2', 'x3'] as const) out[key] = rig.x + (rig[key] - rig.x) * way + dx;
  if (way > 0) return out;
  for (const key of ['a', 'b', 'l'] as const) {
    const side = key === 'l' ? 1 : -1;
    [out[`${key}0`], out[`${key}1`]] = [side * rig[`${key}1`], side * rig[`${key}0`]];
  }
  out.k2 = -rig.k2;
  out.k3 = -rig.k3;
  return out;
}

/** Poses a Person that is already on the page. */
export function draw(person: Element, rig: Rig) {
  const [head, body] = person.children;
  for (const [key, value] of Object.entries({ cx: rig.hx, cy: rig.hy, rx: rig.rx, ry: rig.ry })) head.setAttribute(key, value.toFixed(2));
  body.setAttribute('d', outline(rig));
}
