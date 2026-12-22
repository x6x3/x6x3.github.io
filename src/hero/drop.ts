import type { Point } from '../mark/geometry';
import { nearest, smooth } from './figure';

const SIZE = 25;

/** An ellipse of glass: half its length and width, and the direction it points. */
export type Bead = { at: Point; long: number; wide: number; way: number };

/** Follows a goal without overshooting it. */
export class Spring {
  speed = 0;
  constructor(public value = 0, private rest = 0.002) {}
  step(goal: number, rate: number, dt: number) {
    const pull = rate * rate * (goal - this.value) - 2 * rate * this.speed;
    this.speed += pull * dt;
    this.value += this.speed * dt;
    if (Math.abs(goal - this.value) > this.rest || Math.abs(this.speed) > this.rest * 6) return true;
    this.value = goal;
    this.speed = 0;
    return false;
  }
}

/** The loose drop. It lives inside the figure, comes out to read, and goes back. */
export class Drop {
  private x = new Spring(127, 0.05);
  private y = new Spring(168, 0.05);
  private hold = new Spring(1);
  private home = true;

  step(goal: Point | null, housed: boolean, dt: number) {
    if (goal && this.home) {
      const [x, y] = nearest(goal);
      Object.assign(this.x, { value: x, speed: 0 });
      Object.assign(this.y, { value: y, speed: 0 });
    }
    const to = goal ?? nearest([this.x.value, this.y.value]);
    const rate = goal ? 9.5 : 4.6;
    const moving = [
      this.x.step(to[0], rate, dt),
      this.y.step(to[1], rate, dt),
      this.hold.step(goal || housed ? 1 : 0, 6, dt),
    ].some(Boolean);
    this.home = !goal && !moving;
    return moving;
  }

  get bead(): Bead {
    const at: Point = [this.x.value, this.y.value];
    const [hx, hy] = nearest(at);
    const out = this.home ? 0 : smooth(0, 30, Math.hypot(hx - at[0], hy - at[1])) * this.hold.value;
    const r = -24 + (SIZE + 24) * out;
    const speed = Math.hypot(this.x.speed, this.y.speed);
    const stretch = r > 0 ? 1 + 0.42 * (1 - Math.exp(-speed / 520)) : 1;
    return { at, long: r * stretch, wide: r / Math.sqrt(stretch), way: Math.atan2(this.y.speed, this.x.speed) };
  }
}
