export type Pnt = readonly [number, number];
export type Limb = readonly [joint: Pnt, tip: Pnt];
export type Pose = {
  head: { at: Pnt; rx: number; ry: number };
  hub: Pnt;
  limb: readonly [Limb, Limb, Limb, Limb];
};

export const BOX = 256;
export const STRK = 26;

const mid = (a: Pnt, b: Pnt): Pnt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const hub: Pnt = [126.8, 168.2];
const strt = (tip: Pnt): Limb => [mid(hub, tip), tip];

export const WAVE: Pose = {
  head: { at: [110, 57], rx: 29, ry: 37 },
  hub,
  limb: [strt([55, 137]), strt([207, 82]), strt([62, 238]), strt([189, 238])],
};
