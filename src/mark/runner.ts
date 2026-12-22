import { ENDS, GROUND, LANDS, LOOK, OVER, pace, STAND, STEP, STEPS } from './poses';
import { place, type Channel, type Rig } from './rig';

const FASTEST = 900;
const IDLE = 0.11;

/** How quickly each part of him comes round to what the rest is doing. Hands and head arrive last. */
const HURRY: Partial<Record<Channel, number>> = { x: 8.5, hx: 7, hy: 8, a0: 8, a1: 9, b0: 6, b1: 6.5, x2: 10, x3: 10, y2: 17, y3: 17 };
const bump = (t: number, long: number) => (t < long ? Math.sin((Math.PI * t) / long) ** 2 : 0);

/** Standing still on spot `k`. */
function rest(k: number, way: number, t: number, reading = false) {
  const { ...rig } = reading ? LOOK : STAND;
  const hub = LANDS + k * STEP + OVER * way;
  const [foot, other] = k % 2 ? [3, 2] as const : [2, 3] as const;
  const feet = [rig.x2, rig.x3];
  rig[`x${foot}`] = feet[0];
  rig[`x${other}`] = feet[1];
  // The weight comes down over the front foot before he straightens up.
  const weight = bump(t, 0.42);
  rig.y += 13 * weight;
  rig.hy += 11 * bump(t - 0.05, 0.42);
  rig.hx -= 16 * weight;
  return place(rig, hub - rig.x, way);
}

/**
 * Carries him to wherever the scroll has got to. He runs while it moves, finishes the step he is in when it stops,
 * and turns round to go back. Asks for no frames once he stands.
 */
export function runner(show: (rig: Rig, s: number) => void) {
  const names = Object.keys(STAND) as Channel[];
  let goal: number | null = null;
  let [s, v, way, spot] = [ENDS[0], 0, 1, 0] as number[];
  let running = false;
  let reading = false;
  let since = 9;
  let idle = 0;
  let id = 0;
  let last = 0;
  let now = rest(0, 1, 9);
  let speed = {} as Rig;
  let off = {} as Rig;
  let drift = {} as Rig;

  const target = () => {
    const next = aim();
    // On the spot, a foot that has to go somewhere else is picked up first.
    if (!running) for (const i of [2, 3] as const) next[`y${i}`] -= Math.min(24, 4 * Math.sqrt(Math.abs(off[`x${i}`] ?? 0)));
    return next;
  };
  const aim = () => (running ? pace(s, way, Math.abs(v) / FASTEST) : rest(spot, way, reading ? 9 : since, reading));
  /** Whatever changes, he goes on from where he is and how fast he is moving. */
  const change = (set: () => void) => {
    set();
    since = 0;
    for (const i of [2, 3] as const) off[`x${i}`] = now[`x${i}`] - aim()[`x${i}`];
    const next = target();
    for (const name of names) {
      off[name] = now[name] - next[name];
      drift[name] = (speed[name] ?? 0) - (running && name === 'x' ? v : 0);
    }
  };
  const stand = (k: number) => LANDS + k * STEP + OVER * way;
  /** The spot for a stop: close to the goal, and never behind him. */
  const stop = (wanted: number) => {
    const ahead = (s - stand(0)) / STEP;
    const k = way > 0 ? Math.max(Math.ceil(ahead), Math.round(wanted)) : Math.min(Math.floor(ahead), Math.round(wanted));
    return Math.min(STEPS, Math.max(0, k));
  };

  const step = (time: number) => {
    const dt = last ? Math.min(0.034, (time - last) / 1000) : 1 / 60;
    last = time;
    idle += dt;
    since += dt;
    const far = goal! - s;
    if (running) {
      const back = far * way < -20;
      const ends = back || idle > IDLE;
      if (ends) spot = stop(back ? -way * STEPS : (goal! - ENDS[0]) / STEP);
      const to = ends ? stand(spot) : goal!;
      v += ((to - s) * 64 - 16 * v) * dt;
      v = Math.max(-FASTEST, Math.min(FASTEST, v));
      s += v * dt;
      if (ends && (to - s) * way <= ENDS[0]) change(() => (running = false));
    } else {
      s = stand(spot);
      const ahead = goal! - (ENDS[0] + spot * STEP);
      if (Math.abs(ahead) > STEP * 0.6 && since > 0.16) change(() => {
        way = Math.sign(ahead);
        s = now.x;
        v = speed.x ?? 0;
        running = true;
        reading = false;
      });
      else if (spot === STEPS && way > 0 && !reading && since > 0.3) change(() => (reading = true));
      else if (way < 0 && since > 0.5) change(() => (way = 1));
    }
    const next = target();
    let moving = running || since < 0.5 || (spot === STEPS && !reading) || way < 0;
    for (const name of names) {
      const foot = name === 'x2' ? now.y2 : name === 'x3' ? now.y3 : 0;
      const w = (HURRY[name] ?? 11) * (foot ? Math.min(1, 0.1 + (GROUND - foot) / 8) : 1);
      const push = drift[name] + w * off[name];
      const fade = Math.exp(-w * dt);
      off[name] = (off[name] + push * dt) * fade;
      drift[name] = (drift[name] - w * push * dt) * fade;
      if (Math.abs(off[name]) > 0.04) moving = true;
      const value = next[name] + (moving ? off[name] : 0);
      speed[name] = (value - now[name]) / dt;
      now[name] = value;
    }
    show(now, now.x);
    id = moving ? requestAnimationFrame(step) : 0;
    if (!id) last = 0;
  };

  return {
    to(p: number) {
      const next = ENDS[0] + (ENDS[1] - ENDS[0]) * p;
      if (goal === null) {
        spot = Math.round(p * STEPS);
        s = ENDS[0] + spot * STEP;
        reading = spot === STEPS;
        now = rest(spot, 1, 9, reading);
        for (const name of names) off[name] = drift[name] = speed[name] = 0;
        show(now, s);
      } else if (next !== goal) idle = 0;
      goal = next;
      if (!id && Math.abs(next - ENDS[0] - spot * STEP) > STEP * 0.6) id = requestAnimationFrame(step);
    },
    stop: () => cancelAnimationFrame(id),
  };
}
