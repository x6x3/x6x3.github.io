import type { Limb, Point, Pose } from './geometry';

/** A pose as numbers that can be tweened: positions, then an angle and a length for both halves of each limb. */
export type Rig = Record<'x' | 'y' | 'hx' | 'hy' | 'rx' | 'ry' | `${'a' | 'm' | 'b' | 'n'}${0 | 1 | 2 | 3}`, number>;

const RAD = Math.PI / 180;
const LIMBS = [0, 1, 2, 3] as const;

/** Degrees, 0 pointing down, 90 forward, 180 up. */
const angle = (a: Point, b: Point) => Math.atan2(b[0] - a[0], b[1] - a[1]) / RAD;
const reach = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const from = ([x, y]: Point, turn: number, length: number): Point => [
  x + length * Math.sin(turn * RAD),
  y + length * Math.cos(turn * RAD),
];

export function flex({ hub, head, limbs }: Pose): Rig {
  const rig = { x: hub[0], y: hub[1], hx: head.at[0], hy: head.at[1], rx: head.rx, ry: head.ry } as Rig;
  for (const i of LIMBS) {
    const [joint, tip] = limbs[i];
    rig[`a${i}`] = angle(hub, joint);
    rig[`m${i}`] = reach(hub, joint);
    rig[`b${i}`] = angle(joint, tip);
    rig[`n${i}`] = reach(joint, tip);
  }
  return rig;
}

/** The limbs are built outwards from the hub, so they always meet there. */
export function bend(rig: Rig): Pose {
  const hub: Point = [rig.x, rig.y];
  const [a, b, c, d] = LIMBS.map((i): Limb => {
    const joint = from(hub, rig[`a${i}`], rig[`m${i}`]);
    return [joint, from(joint, rig[`b${i}`], rig[`n${i}`])];
  });
  return { hub, head: { at: [rig.hx, rig.hy], rx: rig.rx, ry: rig.ry }, limbs: [a, b, c, d] };
}

/** Between two poses. Limbs swing around the hub instead of sliding, so they never shorten on the way. */
export function mix(a: Pose, b: Pose, t: number): Pose {
  const [now, to] = [flex(a), flex(b)];
  for (const key of Object.keys(now) as (keyof Rig)[]) {
    const gap = to[key] - now[key];
    now[key] += t * (/^[ab]/.test(key) ? ((gap + 540) % 360) - 180 : gap);
  }
  return bend(now);
}

const xy = ([x, y]: Point) => `${+x.toFixed(1)} ${+y.toFixed(1)}`;

export const outline = ({ hub, limbs }: Pose) =>
  limbs.map(([joint, tip]) => `M${xy(hub)}L${xy(joint)}L${xy(tip)}`).join('');

/** Poses a Person that is already on the page. */
export function draw(person: Element, pose: Pose) {
  const [head, body] = person.children;
  const { at, rx, ry } = pose.head;
  for (const [key, value] of Object.entries({ cx: at[0], cy: at[1], rx, ry })) head.setAttribute(key, value.toFixed(1));
  body.setAttribute('d', outline(pose));
}
