import type { Point } from '../mark/geometry';
import { nearest, smooth } from './figure';

const SIZE = 25;

/** An ellipse of glass: half its length and width, and the direction it points. */
export type Bead = { at: Point; long: number; wide: number; way: number };
/** A ring in the bytes: where it started, how many seconds ago, and how strong it still is. */
export type Ripple = readonly [x: number, y: number, age: number, force: number];

/** Follows a goal. At a damping of 1 it never passes it; below that it arrives with a little weight. */
export class Spring {
  speed = 0;
  constructor(public value = 0, private rest = 0.002, private damping = 1) {}
  step(goal: number, rate: number, dt: number) {
    const pull = rate * rate * (goal - this.value) - 2 * this.damping * rate * this.speed;
    this.speed += pull * dt;
    this.value += this.speed * dt;
    if (Math.abs(goal - this.value) > this.rest || Math.abs(this.speed) > this.rest * 6) return true;
    this.value = goal;
    this.speed = 0;
    return false;
  }
}

const LIFE = 1.25;

/** The rings running through the bytes. Four at most, the oldest gives way. */
export class Ripples {
  private rings: { at: Point; age: number; force: number }[] = [];
  add(at: Point, force: number) {
    this.rings.unshift({ at, age: 0, force });
    this.rings.length = Math.min(this.rings.length, 4);
  }
  step(dt: number) {
    for (const ring of this.rings) ring.age += dt;
    this.rings = this.rings.filter(({ age }) => age < LIFE);
    return this.rings.length > 0;
  }
  get list() {
    return this.rings.map(({ at, age, force }): Ripple => [...at, age, force * smooth(0, 0.08, age) * (1 - age / LIFE) ** 2]);
  }
}

/** The loose drop. It lives inside the figure, comes out to read, and goes back. */
export class Drop {
  private x = new Spring(127, 0.05);
  private y = new Spring(168, 0.05);
  private hold = new Spring(1);
  /** The skin swings between long and round after every change of pace. */
  private skin = new Spring(0, 0.004, 0.24);
  private home = true;
  private way = 0;
  private free = false;
  private last: Point = [0, 0];

  constructor(private ripples: Ripples) {}

  step(goal: Point | null, housed: boolean, dt: number) {
    if (goal && this.home) {
      const [x, y] = nearest(goal);
      Object.assign(this.x, { value: x, speed: 0 });
      Object.assign(this.y, { value: y, speed: 0 });
      this.last = [x, y];
    }
    const to = goal ?? nearest([this.x.value, this.y.value]);
    const rate = goal ? 9 : 4.8;
    const moving = [
      this.x.step(to[0], rate, dt),
      this.y.step(to[1], rate, dt),
      this.hold.step(goal || housed ? 1 : 0, 6, dt),
    ].some(Boolean);
    const speed = Math.hypot(this.x.speed, this.y.speed);
    if (speed > 6) {
      let by = Math.atan2(this.y.speed, this.x.speed) - this.way;
      by -= Math.PI * Math.round(by / Math.PI);
      this.way += by * (1 - Math.exp(-dt * Math.min(18, speed / 9)));
    }
    const swinging = this.skin.step(0.46 * (1 - Math.exp(-speed / 420)), 17, dt);
    this.home = !goal && !moving;
    this.stir();
    return moving || (swinging && !this.home);
  }

  private get out() {
    const at: Point = [this.x.value, this.y.value];
    const [hx, hy] = nearest(at);
    return this.home ? 0 : smooth(0, 30, Math.hypot(hx - at[0], hy - at[1])) * this.hold.value;
  }

  private stir() {
    const at: Point = [this.x.value, this.y.value];
    const free = this.out > (this.free ? 0.55 : 0.85);
    const far = Math.hypot(at[0] - this.last[0], at[1] - this.last[1]);
    if (free === this.free && !(free && far > 74)) return;
    if (free !== this.free) this.skin.speed += free ? 3 : -5;
    this.ripples.add(at, free === this.free ? 1.5 : 2.4);
    this.free = free;
    this.last = at;
  }

  get bead(): Bead {
    const r = -24 + (SIZE + 24) * this.out;
    const stretch = r > 0 ? 1 + Math.max(-0.22, this.skin.value) : 1;
    return { at: [this.x.value, this.y.value], long: r * stretch, wide: r / Math.sqrt(stretch), way: this.way };
  }
}
