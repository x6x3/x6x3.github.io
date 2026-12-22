export type Point = readonly [number, number];
export type Limb = readonly [joint: Point, tip: Point];
export type Pose = {
  head: { at: Point; rx: number; ry: number };
  hub: Point;
  /** Left arm, right arm, left leg, right leg. At rest every joint lies on the straight line of the x. */
  limbs: readonly [Limb, Limb, Limb, Limb];
};

export const BOX = 256;
export const STROKE = 26;

const mid = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const hub: Point = [126.8, 168.2];
const straight = (tip: Point): Limb => [mid(hub, tip), tip];

/** The mark: a 0 for a head, an x for a body, one arm up. */
export const WAVE: Pose = {
  head: { at: [110, 57], rx: 29, ry: 37 },
  hub,
  limbs: [straight([55, 137]), straight([207, 82]), straight([62, 238]), straight([189, 238])],
};
