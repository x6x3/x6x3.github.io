import { bend } from './bend';
import { BODY, drop as dropLens, FRAME } from './lens';

/** Chromium: the compositor refracts the live page. */
export function mount(el: HTMLElement) {
  const over = el.hasAttribute('data-over');
  const panel = el.matches('.glass-panel');
  const part = (name: string) => el.querySelector<HTMLElement>(`:scope > .glass-${name}, :scope > .glass-top > .glass-${name}`);
  const drop = part('drop');
  const stops = [
    bend(part('body')!, { lens: () => (panel ? FRAME : BODY), soft: over ? 0 : 1.5, dim: !over }),
    bend(part('dent')!, { swell: 5 }),
  ];
  if (drop) stops.push(bend(drop, { lens: () => dropLens(el) }));
  el.dataset.glass = 'native';
  return () => {
    delete el.dataset.glass;
    stops.forEach((stop) => stop());
  };
}
