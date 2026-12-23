import type { Pnt } from '../mark/geometry';
import { near, smth } from './figure';

const SIZE = 25;

export type Bead = { at: Pnt; long: number; wide: number; way: number };
export type Rip = readonly [x: number, y: number, age: number, force: number];

export class Sprg {
  spd = 0;
  constructor(public val = 0, private rest = 0.002, private damp = 1) {}
  step(goal: number, rate: number, dt: number) {
    const pull = rate * rate * (goal - this.val) - 2 * this.damp * rate * this.spd;
    this.spd += pull * dt;
    this.val += this.spd * dt;
    if (Math.abs(goal - this.val) > this.rest || Math.abs(this.spd) > this.rest * 6) return true;
    this.val = goal;
    this.spd = 0;
    return false;
  }
}

const LIFE = 1.25;

export class Rips {
  private ring: { at: Pnt; age: number; frc: number }[] = [];
  add(at: Pnt, frc: number) {
    this.ring.unshift({ at, age: 0, frc });
    this.ring.length = Math.min(this.ring.length, 4);
  }
  step(dt: number) {
    for (const ring of this.ring) ring.age += dt;
    this.ring = this.ring.filter(({ age }) => age < LIFE);
    return this.ring.length > 0;
  }
  get list() {
    return this.ring.map(({ at, age, frc: forc }): Rip => [...at, age, forc * smth(0, 0.08, age) * (1 - age / LIFE) ** 2]);
  }
}

export class Drop {
  private x = new Sprg(127, 0.05);
  private y = new Sprg(168, 0.05);
  private hold = new Sprg(1);
  private skin = new Sprg(0, 0.004, 0.24);
  private home = true;
  private way = 0;
  private free = false;
  private last: Pnt = [0, 0];

  constructor(private rips: Rips) {}

  step(goal: Pnt | null, inn: boolean, dt: number) {
    if (goal && this.home) {
      const [x, y] = near(goal);
      Object.assign(this.x, { val: x, spd: 0 });
      Object.assign(this.y, { val: y, spd: 0 });
      this.last = [x, y];
    }
    const to = goal ?? near([this.x.val, this.y.val]);
    const rate = goal ? 9 : 4.8;
    const mvng = [
      this.x.step(to[0], rate, dt),
      this.y.step(to[1], rate, dt),
      this.hold.step(goal || inn ? 1 : 0, 6, dt),
    ].some(Boolean);
    const spd = Math.hypot(this.x.spd, this.y.spd);
    if (spd > 6) {
      let by = Math.atan2(this.y.spd, this.x.spd) - this.way;
      by -= Math.PI * Math.round(by / Math.PI);
      this.way += by * (1 - Math.exp(-dt * Math.min(18, spd / 9)));
    }
    const swgg = this.skin.step(0.46 * (1 - Math.exp(-spd / 420)), 17, dt);
    this.home = !goal && !mvng;
    this.stir();
    return mvng || (swgg && !this.home);
  }

  private get out() {
    const at: Pnt = [this.x.val, this.y.val];
    const [hx, hy] = near(at);
    return this.home ? 0 : smth(0, 30, Math.hypot(hx - at[0], hy - at[1])) * this.hold.val;
  }

  private stir() {
    const at: Pnt = [this.x.val, this.y.val];
    const free = this.out > (this.free ? 0.55 : 0.85);
    const far = Math.hypot(at[0] - this.last[0], at[1] - this.last[1]);
    if (free === this.free && !(free && far > 74)) return;
    if (free !== this.free) this.skin.spd += free ? 3 : -5;
    this.rips.add(at, free === this.free ? 1.5 : 2.4);
    this.free = free;
    this.last = at;
  }

  get bead(): Bead {
    const r = -24 + (SIZE + 24) * this.out;
    const strc = r > 0 ? 1 + Math.max(-0.22, this.skin.val) : 1;
    return { at: [this.x.val, this.y.val], long: r * strc, wide: r / Math.sqrt(strc), way: this.way };
  }
}
