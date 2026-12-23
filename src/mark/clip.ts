import type { Chan, Rig } from './rig';

export type Key = readonly [at: number, change: Partial<Rig>];
type Trk = { at: number[]; v: number[]; slp: number[] };

function slps(at: number[], v: number[]) {
  const rise = v.slice(1).map((to, i) => (to - v[i]) / (at[i + 1] - at[i]));
  return v.map((_, i) => {
    const [prev, next] = [rise[i - 1], rise[i]];
    if (prev === undefined || next === undefined || prev * next <= 0) return 0;
    const [h0, h1] = [at[i] - at[i - 1], at[i + 1] - at[i]];
    const [w0, w1] = [2 * h1 + h0, h1 + 2 * h0];
    return (w0 + w1) / (w0 / prev + w1 / next);
  });
}

function read({ at, v, slp: slop }: Trk, t: number) {
  const last = at.length - 1;
  if (t <= at[0]) return v[0];
  if (t >= at[last]) return v[last];
  let i = 0;
  while (at[i + 1] < t) i++;
  const long = at[i + 1] - at[i];
  const u = (t - at[i]) / long;
  const w = 1 - u;
  return v[i] * w * w * (1 + 2 * u) + v[i + 1] * u * u * (3 - 2 * u) + long * u * w * (slop[i] * w - slop[i + 1] * u);
}

export type Clip = { (t: number): Rig; long: number };

export function clip(rest: Rig, keys: readonly Key[], late: Partial<Record<Chan, number>> = {}): Clip {
  const nams = Object.keys(rest) as Chan[];
  const trks = nams.map((name): Trk => {
    const on = keys.filter(([, chg]) => chg[name] !== undefined);
    const lag = late[name] ?? 0;
    const at = on.map(([when]) => when + lag);
    const v = on.map(([, chg]) => chg[name]!);
    if (!at.length || at[0] > lag) {
      at.unshift(lag);
      v.unshift(rest[name]);
    }
    return { at, v, slp: slps(at, v) };
  });
  const pose = (t: number) => Object.fromEntries(nams.map((name, i) => [name, read(trks[i], t)])) as Rig;
  return Object.assign(pose, { long: Math.max(...trks.map(({ at }) => at.at(-1)!)) });
}

export function play(move: { long: number }, show: (t: number) => void) {
  let strt = 0;
  let id = requestAnimationFrame(function step(now) {
    strt ||= now;
    const t = Math.min(move.long, (now - strt) / 1000);
    show(t);
    id = t < move.long ? requestAnimationFrame(step) : 0;
  });
  return { isac: () => id > 0, kill: () => cancelAnimationFrame(id) };
}
