import type { Channel, Rig } from './rig';

/** A moment and what is different by then. Whatever is left out travels on to the next key that names it. */
export type Key = readonly [at: number, change: Partial<Rig>];
type Track = { at: number[]; v: number[]; slope: number[] };

/** Slow at every turning point, fast between, and never past a key. */
function slopes(at: number[], v: number[]) {
  const rise = v.slice(1).map((to, i) => (to - v[i]) / (at[i + 1] - at[i]));
  return v.map((_, i) => {
    const [before, after] = [rise[i - 1], rise[i]];
    if (before === undefined || after === undefined || before * after <= 0) return 0;
    const [h0, h1] = [at[i] - at[i - 1], at[i + 1] - at[i]];
    const [w0, w1] = [2 * h1 + h0, h1 + 2 * h0];
    return (w0 + w1) / (w0 / before + w1 / after);
  });
}

function read({ at, v, slope }: Track, t: number) {
  const last = at.length - 1;
  if (t <= at[0]) return v[0];
  if (t >= at[last]) return v[last];
  let i = 0;
  while (at[i + 1] < t) i++;
  const long = at[i + 1] - at[i];
  const u = (t - at[i]) / long;
  const w = 1 - u;
  return v[i] * w * w * (1 + 2 * u) + v[i + 1] * u * u * (3 - 2 * u) + long * u * w * (slope[i] * w - slope[i + 1] * u);
}

export type Clip = { (t: number): Rig; long: number };

/** A movement from its keys. `late` lets hands and head trail the rest of him, in the keys' own time. */
export function clip(rest: Rig, keys: readonly Key[], late: Partial<Record<Channel, number>> = {}): Clip {
  const names = Object.keys(rest) as Channel[];
  const tracks = names.map((name): Track => {
    const on = keys.filter(([, change]) => change[name] !== undefined);
    const lag = late[name] ?? 0;
    const at = on.map(([when]) => when + lag);
    const v = on.map(([, change]) => change[name]!);
    if (!at.length || at[0] > lag) {
      at.unshift(lag);
      v.unshift(rest[name]);
    }
    return { at, v, slope: slopes(at, v) };
  });
  const pose = (t: number) => Object.fromEntries(names.map((name, i) => [name, read(tracks[i], t)])) as Rig;
  return Object.assign(pose, { long: Math.max(...tracks.map(({ at }) => at.at(-1)!)) });
}

/** Plays a movement once, in seconds. */
export function play(move: { long: number }, show: (t: number) => void) {
  let start = 0;
  let id = requestAnimationFrame(function step(now) {
    start ||= now;
    const t = Math.min(move.long, (now - start) / 1000);
    show(t);
    id = t < move.long ? requestAnimationFrame(step) : 0;
  });
  return { isActive: () => id > 0, kill: () => cancelAnimationFrame(id) };
}
