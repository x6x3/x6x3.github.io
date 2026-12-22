import { gsap } from '../motion/gsap';
import type { Pose } from './geometry';
import { bend, draw, flex } from './rig';

export type Manner = {
  /** How far the arm drops before it rises, as a share of the full anticipation. */
  dip?: number;
  /** How far the head makes room for the arm. */
  back?: number;
  /** How far hanging legs swing along, in degrees. */
  legs?: number;
};

/** One small wave, ending in the pose it began with. The hand trails the elbow and the body answers the arm. */
export function wave(person: Element, rest: Pose, { dip = 1, back = 7, legs = 0 }: Manner = {}) {
  const now = flex(rest);
  now.b1 = (now.b1 + 360) % 360;
  const { a1, b1, x, y, hx, hy, b2, b3 } = now;
  return gsap
    .timeline({ defaults: { ease: 'sine.inOut' }, onUpdate: () => draw(person, bend(now)) })
    .to(now, { a1: a1 - 20 * dip, b1: b1 - 46 * dip, y: y + 4, hx: hx - 4, hy: hy + 7, duration: 0.24, ease: 'power2.out' })
    .to(now, { a1: 143, duration: 0.34, ease: 'power3.out' })
    .to(now, { b1: 177, y: y - 3, duration: 0.34, ease: 'power2.out' }, '<0.07')
    .to(now, { hx: hx - back, hy: hy - 3, duration: 0.3 }, '<-0.05')
    .to(now, { b1: 108, duration: 0.2 }, '-=0.1')
    .to(now, { a1: 138, hx: hx - back + 4, duration: 0.22 }, '<0.03')
    .to(now, { b1: 172, duration: 0.2 })
    .to(now, { a1: 142, hx: hx - back, duration: 0.22 }, '<0.03')
    .to(now, { b1: 118, duration: 0.21 })
    .to(now, { a1, x, y, duration: 0.55, ease: 'power2.inOut' }, '-=0.06')
    .to(now, { b1, duration: 0.6, ease: 'power2.out' }, '<0.1')
    .to(now, { hx, hy, duration: 0.55, ease: 'power2.inOut' }, '<0.04')
    .to(now, { b2: b2 + legs, b3: b3 - legs * 0.7, duration: 0.42 }, 0.12)
    .to(now, { b2: b2 - legs * 0.6, b3: b3 + legs * 0.5, duration: 0.5 }, 0.54)
    .to(now, { b2, b3, duration: 0.6 }, 1.04);
}
