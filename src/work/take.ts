import { gsap } from '../motion/gsap';
import { foll } from '../motion/scroll';
import { fone, type Pose } from './fone';

const clip = (n: number) => Math.min(1, Math.max(0, n));
const part = (t: number, a: number, b: number) => clip((t - a) / (b - a));
const soft = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const pop = gsap.parseEase('back.out(1.5)');
const come = gsap.parseEase('sine.inOut');
const DEG = Math.PI / 180;
const MOST = 4.2e6;

export function pose(t: number, slot: { x: number; y: number; w: number; h: number }): Pose {
  const turn = come(part(t, 0.27, 0.53));
  const rise = part(t, 0.05, 0.3);
  const lay = soft(part(t, 0.71, 0.92));
  const open = t < 0.64 ? pop(part(t, 0.52, 0.59)) : 1 - soft(part(t, 0.65, 0.71));
  const lift = part(t, 0.73, 0.95);
  const room = Math.min(slot.w * 0.72, slot.h * 0.43);
  const flat = Math.min(slot.w * 0.46, slot.h * 0.4);
  const calm = soft(part(t, 0.42, 0.7));
  return {
    x: slot.x + slot.w * mix(0.5, slot.w > 560 ? 0.38 : 0.41, lay),
    y: slot.y + slot.h * mix(0.5, 0.52, lay),
    w: mix(room, flat, lay),
    tip: mix(mix(0.26 - 0.14 * rise, 0.05, turn), -54 * DEG, lay),
    roll: mix(mix(0.2 - 0.06 * rise, 0.05, turn), 40 * DEG, lay),
    yaw: mix(mix((-214 + 34 * rise) * DEG, -26 * DEG, turn), mix(-26, -12, calm) * DEG * (1 - lay), turn),
    pan: open,
    lift: (at) => soft(part(lift, at, at + 0.55)),
    fall: soft(part(t, 0.75, 0.94)),
  };
}

export function take(el: HTMLElement) {
  const slot = el.querySelector<HTMLElement>('.hexa-slot')!;
  const pin = el.firstElementChild as HTMLElement;
  const lay = document.createElement('canvas');
  lay.className = 'hexa-lay';
  lay.role = 'img';
  lay.ariaLabel = slot.querySelector('img')!.alt;
  pin.prepend(lay);
  const tags = [...el.querySelectorAll<HTMLElement>('.tag')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let make: Awaited<ReturnType<typeof fone>> | null = null;
  let left = false;
  let now = calm ? 1 : 0;
  let seen = false;
  const room = { x: 0, y: 0, w: 1, h: 1 };

  const draw = () => {
    if (!make || (!seen && !calm)) return;
    make.draw(pose(now, room));
    const lit = part(now, 0.92, 0.99);
    tags.forEach((tag) => (tag.style.opacity = `${lit}`));
  };
  const size = () => {
    if (!make) return;
    const [a, b] = [pin, slot].map((one) => one.getBoundingClientRect());
    Object.assign(room, { x: b.left - a.left, y: b.top - a.top, w: b.width, h: b.height });
    make.size(a.width, a.height, Math.min(2, devicePixelRatio, Math.sqrt(MOST / (a.width * a.height))));
    const end = pose(1, room);
    for (const tag of tags) {
      const [x, y] = make.spot(end, ...(tag.dataset.at!.split(' ').map(Number) as [number, number, number]));
      tag.style.left = `${x}px`;
      tag.style.top = `${y}px`;
    }
    draw();
  };
  const far = new IntersectionObserver(([{ isIntersecting: near }]) => {
    if (!near) return;
    far.disconnect();
    fone(lay).then((one) => {
      if (left) return one.free();
      make = one;
      seen = true;
      size();
      el.dataset.on = '';
    }, () => {
      if (!left) delete el.dataset.live;
    });
  }, { rootMargin: '150%' });
  far.observe(el);
  const szs = new ResizeObserver(size);
  szs.observe(pin);
  const quit = calm ? () => {} : foll(el, (p) => {
    now = p;
    draw();
  }, { from: 1, to: 1, lag: 0.09 });
  return () => {
    left = true;
    quit();
    far.disconnect();
    szs.disconnect();
    make?.free();
    lay.remove();
    delete el.dataset.on;
  };
}
