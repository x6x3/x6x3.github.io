/** Critically damped: starts and stops softly, keeps its speed when the target changes, never overshoots from rest. */
export class Spring {
  value = 0;
  private speed = 0;

  constructor(private tolerance: number, value = 0) {
    this.value = value;
  }

  set(value: number) {
    this.value = value;
    this.speed = 0;
  }

  /** Returns true while it still has somewhere to go. */
  step(target: number, rate: number, seconds: number) {
    const gap = this.value - target;
    const push = this.speed + rate * gap;
    const fade = Math.exp(-rate * seconds);
    this.value = target + (gap + push * seconds) * fade;
    this.speed = (this.speed - rate * push * seconds) * fade;
    if (Math.abs(this.value - target) > this.tolerance || Math.abs(this.speed) > this.tolerance * rate) return true;
    this.set(target);
    return false;
  }
}
