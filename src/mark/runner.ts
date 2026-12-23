import { ENDS, GRND, LAND, LOOK, OVER, pace, STND, STEP, STPS } from './poses';
import { plc, type Chan, type Rig } from './rig';

const FAST = 900;
const IDLE = 0.11;

const RUSH: Partial<Record<Chan, number>> = { x: 8.5, hx: 7, hy: 8, a0: 8, a1: 9, b0: 6, b1: 6.5, x2: 10, x3: 10, y2: 17, y3: 17 };
const bump = (t: number, long: number) => (t < long ? Math.sin((Math.PI * t) / long) ** 2 : 0);

function rest(k: number, way: number, t: number, read = false) {
  const { ...rig } = read ? LOOK : STND;
  const hub = LAND + k * STEP + OVER * way;
  const [foot, oth] = k % 2 ? [3, 2] as const : [2, 3] as const;
  const feet = [rig.x2, rig.x3];
  rig[`x${foot}`] = feet[0];
  rig[`x${oth}`] = feet[1];
  const wt = bump(t, 0.42);
  rig.y += 13 * wt;
  rig.hy += 11 * bump(t - 0.05, 0.42);
  rig.hx -= 16 * wt;
  return plc(rig, hub - rig.x, way);
}

export function run(show: (rig: Rig, s: number) => void) {
  const nams = Object.keys(STND) as Chan[];
  let goal: number | null = null;
  let [s, v, way, spot] = [ENDS[0], 0, 1, 0] as number[];
  let runs = false;
  let read = false;
  let snc = 9;
  let idle = 0;
  let id = 0;
  let last = 0;
  let now = rest(0, 1, 9);
  let spd = {} as Rig;
  let off = {} as Rig;
  let drft = {} as Rig;

  const targ = () => {
    const next = aim();
    if (!runs) for (const i of [2, 3] as const) next[`y${i}`] -= Math.min(24, 4 * Math.sqrt(Math.abs(off[`x${i}`] ?? 0)));
    return next;
  };
  const aim = () => (runs ? pace(s, way, Math.abs(v) / FAST) : rest(spot, way, read ? 9 : snc, read));
  const chg = (set: () => void) => {
    set();
    snc = 0;
    for (const i of [2, 3] as const) off[`x${i}`] = now[`x${i}`] - aim()[`x${i}`];
    const next = targ();
    for (const name of nams) {
      off[name] = now[name] - next[name];
      drft[name] = (spd[name] ?? 0) - (runs && name === 'x' ? v : 0);
    }
  };
  const stnd = (k: number) => LAND + k * STEP + OVER * way;
  const stop = (want: number) => {
    const fore = (s - stnd(0)) / STEP;
    const k = way > 0 ? Math.max(Math.ceil(fore), Math.round(want)) : Math.min(Math.floor(fore), Math.round(want));
    return Math.min(STPS, Math.max(0, k));
  };

  const step = (time: number) => {
    const dt = last ? Math.min(0.034, (time - last) / 1000) : 1 / 60;
    last = time;
    idle += dt;
    snc += dt;
    const far = goal! - s;
    if (runs) {
      const back = far * way < -20;
      const ends = back || idle > IDLE;
      if (ends) spot = stop(back ? -way * STPS : (goal! - ENDS[0]) / STEP);
      const to = ends ? stnd(spot) : goal!;
      v += ((to - s) * 64 - 16 * v) * dt;
      v = Math.max(-FAST, Math.min(FAST, v));
      s += v * dt;
      if (ends && (to - s) * way <= ENDS[0]) chg(() => (runs = false));
    } else {
      s = stnd(spot);
      const fore = goal! - (ENDS[0] + spot * STEP);
      if (Math.abs(fore) > STEP * 0.6 && snc > 0.16) chg(() => {
        way = Math.sign(fore);
        s = now.x;
        v = spd.x ?? 0;
        runs = true;
        read = false;
      });
      else if (spot === STPS && way > 0 && !read && snc > 0.3) chg(() => (read = true));
      else if (way < 0 && snc > 0.5) chg(() => (way = 1));
    }
    const next = targ();
    let mvng = runs || snc < 0.5 || (spot === STPS && !read) || way < 0;
    for (const name of nams) {
      const foot = name === 'x2' ? now.y2 : name === 'x3' ? now.y3 : 0;
      const w = (RUSH[name] ?? 11) * (foot ? Math.min(1, 0.1 + (GRND - foot) / 8) : 1);
      const push = drft[name] + w * off[name];
      const fade = Math.exp(-w * dt);
      off[name] = (off[name] + push * dt) * fade;
      drft[name] = (drft[name] - w * push * dt) * fade;
      if (Math.abs(off[name]) > 0.04) mvng = true;
      const val = next[name] + (mvng ? off[name] : 0);
      spd[name] = (val - now[name]) / dt;
      now[name] = val;
    }
    show(now, now.x);
    id = mvng ? requestAnimationFrame(step) : 0;
    if (!id) last = 0;
  };

  return {
    to(p: number) {
      const next = ENDS[0] + (ENDS[1] - ENDS[0]) * p;
      if (goal === null) {
        spot = Math.round(p * STPS);
        s = ENDS[0] + spot * STEP;
        read = spot === STPS;
        now = rest(spot, 1, 9, read);
        for (const name of nams) off[name] = drft[name] = spd[name] = 0;
        show(now, s);
      } else if (next !== goal) idle = 0;
      goal = next;
      if (!id && Math.abs(next - ENDS[0] - spot * STEP) > STEP * 0.6) id = requestAnimationFrame(step);
    },
    stop: () => cancelAnimationFrame(id),
  };
}
