import { gsap } from './gsap';
import type { PlateFrame } from '../scene/Figure';

const PLATES = ['graphite', 'glass', 'engraving'] as const;
const GAP = 18;
const SHOULDER = 44;

export type Leader = ReturnType<typeof createLeader>;

/** Hairline from the right-hand corner of a plate to the title of its step. */
export function createLeader(svg: SVGSVGElement, titles: ArrayLike<Element>) {
  const group = svg.querySelector('g')!;
  const path = svg.querySelector('path')!;
  const dot = svg.querySelector('circle')!;
  let anchors: PlateFrame['anchors'] | null = null;
  let step: number | null = null;
  let goal: number | null = null;
  let queued = 0;
  let timeline = gsap.timeline();

  const place = () => {
    if (step === null || !anchors || !svg.clientWidth) return;
    const box = svg.getBoundingClientRect();
    const title = titles[step].getBoundingClientRect();
    const [x, y] = anchors[PLATES[step]];
    const end = title.left - box.left - GAP;
    const level = title.top + title.height / 2;
    path.setAttribute('d', `M${x} ${y}L${end - SHOULDER} ${level - box.top}H${end}`);
    dot.setAttribute('cx', `${x}`);
    dot.setAttribute('cy', `${y}`);
    const room = Math.min(level - 110, innerHeight - level - 24);
    group.style.opacity = `${gsap.utils.clamp(0, 1, room / 48)}`;
  };
  const later = () => {
    queued ||= requestAnimationFrame(() => {
      queued = 0;
      place();
    });
  };
  addEventListener('scroll', later, { passive: true });
  addEventListener('resize', later);

  const redraw = () => {
    timeline.kill();
    timeline = gsap.timeline();
    if (step !== null) timeline.to(svg, { opacity: 0, duration: 0.14 });
    timeline.call(() => {
      step = goal;
      place();
    });
    if (goal !== null) {
      timeline
        .set(svg, { opacity: 1 })
        .fromTo(dot, { attr: { r: 0 } }, { attr: { r: 2.5 }, duration: 0.25 })
        .fromTo(path, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.8 }, '<0.05');
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) timeline.progress(1);
  };

  return {
    frame(next: PlateFrame) {
      const first = !anchors;
      anchors = next.anchors;
      if (first) redraw();
      else place();
    },
    aim(next: number | null) {
      if (next === goal) return;
      goal = next;
      if (anchors) redraw();
    },
    dispose() {
      timeline.kill();
      cancelAnimationFrame(queued);
      removeEventListener('scroll', later);
      removeEventListener('resize', later);
      gsap.set([svg, path, dot], { clearProps: 'all' });
    },
  };
}
