import { WAVE, type Pnt } from '../mark/geometry';

export type Sld = readonly [x: number, y: number, z: number];
export type Turn = readonly [yaw: number, pitch: number];
export type Tube = { a: Sld; b: Sld; ra: number; rb: number };
export type Head = { at: Sld; rx: number; ry: number; r: number; turn: number; lean: Turn };
export type Trl = readonly [x: number, from: number, to: number, wide: number];
export type Shp = { head: Head; tube: Tube[]; slak: number; turn: Turn; trls: Trl[]; wet: number };

export type Stat = {
  time: number;
  arm: number;
  hand: number;
  nod: number;
  turn: Turn;
  tips: Turn;
  gone: number;
  flr: number;
  trav: number;
};

export const STND = 1.7;

const LIMB = 15.6;
const RING = 13.6;
const PIV: Sld = [128, 150, -22];
const FAR = 760;
const DEEP = { hub: 0, head: 7, tips: [6, 20, -5, 3], jnts: [2, 9, -3, 1] };

const unit = (v: number) => Math.min(1, Math.max(0, v));
export const smth = (from: number, to: number, v: number) => {
  const t = unit((v - from) / (to - from));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp = (a: Pnt, b: Pnt, t: number): Pnt => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
const spin = ([x, y]: Pnt, [cx, cy]: Pnt, ang: number): Pnt => {
  const [s, c] = [Math.sin(ang), Math.cos(ang)];
  return [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c];
};
const gap = (a: Pnt, b: Pnt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const setl = (t: number, rate: number) =>
  t <= 0 ? 0 : t * rate > 14 ? 1 : 1 - Math.exp(-0.82 * rate * t) * (Math.cos(0.57 * rate * t) + 1.44 * Math.sin(0.57 * rate * t));

function fat(vol: number, len: number, ends = 1) {
  let r = LIMB;
  for (let i = 0; i < 5; i++) {
    const over = Math.PI * r * r * len + (4 / 3) * Math.PI * ends * r ** 3 - vol;
    r = Math.max(1, r - over / (2 * Math.PI * r * len + 4 * Math.PI * ends * r * r + 1e-6));
  }
  return r;
}
const rod = (len: number) => Math.PI * LIMB * LIMB * len + (4 / 3) * Math.PI * LIMB ** 3;
const thin = (r: number) => r - 34 * (1 - smth(0, 5, r));

const BORN = [
  [58, 118, 0.1], [22, 172, 0.0], [176, 128, 0.16], [226, 96, 0.04],
  [92, 232, 0.12], [34, 236, 0.2], [170, 226, 0.06], [222, 214, 0.14],
  [112, 44, 0.02],
] as const;
const FALL = [
  [0.12, 0.98, 4], [0.05, 1.2, 5],
  [0.15, 0.94, 6], [0.03, 1.12, 7],
  [0.17, 0.86, -1], [0.09, 0.9, -1],
  [0.2, 0.82, -1], [0.13, 0.95, -1],
] as const;
const HDFL = [0.09, 0.93] as const;

function proj([x, y, z]: Sld, [yaw, ptch]: Turn): { at: Sld; scl: number } {
  const [dx, dy, dz] = [x - PIV[0], y - PIV[1], z - PIV[2]];
  const [sy, cy, sp, cp] = [Math.sin(yaw), Math.cos(yaw), Math.sin(ptch), Math.cos(ptch)];
  const z1 = dz * cy - dx * sy;
  const z2 = z1 * cp - dy * sp + PIV[2];
  const scal = 1 + (z2 - z) / FAR;
  return { at: [PIV[0] + (dx * cy + dz * sy) * scal, PIV[1] + (dy * cp + z1 * sp) * scal, z2], scl: scal };
}
const btw = (a: Turn, b: Turn, t: number): Turn => [mix(a[0], b[0], t), mix(a[1], b[1], t)];

const run = (t: number, spd: number, trav: number, n: number) => {
  const far = (trav * spd * t * t) / (t + 0.1);
  return far + 5 * Math.sin(far / 19 + n * 2.1) * smth(0, 60, far);
};

export function shpe({ time, arm, hand, nod, turn, tips, gone, flr: floo, trav: trvl }: Stat): Shp {
  const { head, hub: hrt, limb } = WAVE;
  const sag = smth(0, 0.2, gone);
  const up = setl(time - 0.78, 7.5);
  const hub: Pnt = [hrt[0], hrt[1] + 30 * (1 - up) + 9 * sag];
  const shft = hub[1] - hrt[1];
  const drn = (y: number) => (1 - smth(floo - 74, floo - 16, y) * smth(0.04, 0.3, gone)) * (1 - smth(0.7, 0.92, gone));
  const puls = 5 * Math.sin((time - 0.72) * 15) * Math.exp(-6 * Math.max(0, time - 0.72)) * smth(0.66, 0.74, time);

  type Part = { a: Pnt; b: Pnt; ra: number; rb: number; za: number; zb: number; from: Pnt; ran: number };
  const prts: Part[] = limb.flatMap(([jnt, tip], i) => {
    const lift = i === 1 ? arm + 0.75 * (1 - setl(time - 0.98, 6.2)) + 0.34 * sag : 0;
    const foll = i === 1 ? hand + 0.3 * (1 - setl(time - 1.06, 6.2)) : 0;
    const drop = sag * [20, 26, -4, -6][i];
    const move = ([x, y]: Pnt): Pnt => [x, y + shft];
    const elb = spin(move(jnt), hub, lift * 0.6);
    const far = spin(spin(move(tip), hub, lift * 0.6), elb, lift * 0.4 + foll);
    const end: Pnt = [far[0] + (i % 2 ? 1 : -1) * 5 * sag, far[1] + drop];
    const long = setl(time - [0.92, 1.0, 0.78, 0.84][i], 7);
    return [[hub, elb] as const, [elb, end] as const].map(([p, q], half) => {
      const n = i * 2 + half;
      const [bx, by, wait] = BORN[n];
      const spot: Pnt = [hub[0] + 13 * Math.cos(n * 2.4), hub[1] + 13 * Math.sin(n * 2.4) + (n % 2 ? puls : -puls)];
      const way = unit((time - wait - 0.12) / 0.56);
      const home = way * way * (2.3 - 1.3 * way);
      const [ox, oy] = [(bx - spot[0]) * (1 - home), (by - spot[1]) * (1 - home) + 7 * home * (1 - home)];
      const plc = (at: Pnt): Pnt => [mix(spot[0], at[0], long) + ox, mix(spot[1], at[1], long) + oy];
      const [a, b] = [plc(p), plc(q)];
      const grew = smth(wait, wait + 0.3, time);
      const vol = rod(gap(p, q));
      const r = fat(vol, gap(a, b)) * Math.cbrt(grew);

      const [hold, spd] = FALL[n];
      const t = Math.max(0, gone - hold);
      const mid = lerp(a, b, 0.5);
      const ran = run(t, spd, trvl, n);
      const free = smth(0, 0.075, t);
      const tail = Math.min(ran, 44) * (1 - 0.7 * smth(60, 190, ran));
      const bead = fat(vol, tail * 0.4) * 0.92;
      const bot: Pnt = [mid[0], mid[1] + ran];
      return {
        a: lerp(a, [bot[0], bot[1] - tail], free), b: lerp(b, bot, free),
        ra: mix(r * (1 - 0.14 * sag * (half ? 1 : 0.4)), mix(bead, bead * 0.22, unit(tail / 40)), free),
        rb: mix(r * (1 + 0.1 * sag * half), bead, free),
        za: mix(half ? DEEP.jnts[i] : DEEP.hub, 0, free), zb: mix(half ? DEEP.tips[i] : DEEP.jnts[i], 0, free),
        from: mid, ran,
      };
    });
  });

  const trls: Trl[] = prts.map(({ b, rb, from, ran }) => [b[0], from[1], b[1], ran > 6 ? rb * 1.15 : 0]);
  FALL.forEach(([, , down], n) => {
    if (down < 0) return;
    const [mine, oth] = [prts[n], prts[down]];
    const took = 1 - smth(-4, 20, oth.b[1] - mine.b[1]);
    if (!took || !mine.ran || !oth.ran) return;
    const all = Math.cbrt(oth.rb ** 3 + took * mine.rb ** 3) / oth.rb;
    const over = Math.max(0, mine.b[1] - oth.b[1]);
    const move = (p: Pnt): Pnt => [mix(p[0], oth.b[0], took), p[1] - over];
    Object.assign(mine, { a: move(mine.a), b: move(mine.b), ra: mine.ra * Math.cbrt(1 - took), rb: mine.rb * Math.cbrt(1 - took) });
    Object.assign(oth, { ra: oth.ra * all, rb: oth.rb * all });
  });

  const tube = prts.map(({ a, b, ra, rb, za, zb }, n): Tube => {
    const tip = n % 2;
    const left = drn(b[1]);
    const [p, q] = [
      proj([a[0], Math.min(a[1], floo), za], btw(turn, tips, tip ? 0.45 : 0)),
      proj([b[0], Math.min(b[1], floo), zb], btw(turn, tips, tip ? 1 : 0.45)),
    ];
    return { a: p.at, b: q.at, ra: thin(ra * left * p.scl), rb: thin(rb * left * q.scl) };
  });

  const [hold, spee] = HDFL;
  const t = Math.max(0, gone - hold);
  const ran = run(t, spee, trvl, 9);
  const rise = setl(time - 0.86, 7);
  const open = smth(0.98, 1.42, time) * (1 - smth(0.02, 0.17, t));
  const [bx, by, wait] = BORN[8];
  const way = unit((time - wait - 0.12) / 0.6);
  const home = way * way * (2.3 - 1.3 * way);
  const neck: Pnt = [head.at[0] + 8, head.at[1] + head.ry + 14 + shft];
  const stnd = spin([head.at[0], head.at[1] + shft], neck, nod);
  const seat: Pnt = [hub[0] - 4, hub[1] - 12];
  const top: Pnt = [mix(seat[0], stnd[0], rise) + (bx - seat[0]) * (1 - home), mix(seat[1], stnd[1], rise) + (by - seat[1]) * (1 - home) + ran];
  const rnd = 2 * Math.PI * Math.sqrt((head.rx ** 2 + head.ry ** 2) / 2);
  const r = fat(Math.PI * RING * RING * rnd, rnd * open, 1 - open) * Math.cbrt(smth(wait, wait + 0.3, time));
  const look = btw(turn, tips, 0.6);
  const face = proj([top[0], Math.min(top[1], floo), mix(0, DEEP.head, open)], look);
  trls.push([top[0], head.at[1], top[1], ran > 6 ? r * 1.1 : 0]);

  return {
    head: {
      at: face.at, turn: nod, lean: [-Math.tan(look[0]), -Math.tan(look[1])],
      rx: Math.max(3, head.rx * open * Math.cos(look[0]) * face.scl), ry: Math.max(3.6, head.ry * open * Math.cos(look[1]) * face.scl),
      r: thin(r * drn(top[1]) * face.scl),
    },
    tube, turn, trls,
    slak: mix(0.02, 13, Math.max(1 - smth(1.0, STND, time), smth(0, 0.12, gone))),
    wet: smth(0.04, 0.12, gone) * (1 - smth(0.7, 0.95, gone)),
  };
}

const WVS = [[0, 0], [0.17, 0.09], [0.42, -0.27], [0.65, 0.1], [0.88, -0.2], [1.1, 0.045], [1.32, 0]] as const;
export const HAIL = 1.32;
export function hail(t: number) {
  if (t <= 0 || t >= HAIL) return 0;
  const i = WVS.findIndex(([at]) => at > t);
  const [[from, a], [to, b]] = [WVS[i - 1], WVS[i]];
  return mix(a, b, smth(from, to, t));
}

export function near([x, y]: Pnt): Pnt {
  const { head, hub, limb } = WAVE;
  const ang = Math.atan2((y - head.at[1]) / head.ry, (x - head.at[0]) / head.rx);
  const spts: Pnt[] = [[head.at[0] + Math.cos(ang) * head.rx, head.at[1] + Math.sin(ang) * head.ry]];
  for (const [, tip] of limb) {
    const [dx, dy] = [tip[0] - hub[0], tip[1] - hub[1]];
    spts.push(lerp(hub, tip, unit(((x - hub[0]) * dx + (y - hub[1]) * dy) / (dx * dx + dy * dy))));
  }
  return spts.reduce((best, p) => (gap(p, [x, y]) < gap(best, [x, y]) ? p : best));
}
