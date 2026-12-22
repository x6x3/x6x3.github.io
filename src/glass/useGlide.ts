import { useEffect, useRef, type RefObject } from 'react';

const TIME = 620;
const STEPS = 24;
const ease = (t: number, power: number) => 1 - (1 - t) ** power;

type Box = { x: number; y: number; w: number; h: number };

/** The front edge sets off first and the back edge follows, so the drop stretches, thins and gathers again. */
function pour(from: Box, to: Box) {
  const right = to.x + to.w > from.x + from.w;
  return Array.from({ length: STEPS + 1 }, (_, i) => {
    const t = i / STEPS;
    const front = ease(t, 4.2);
    const back = ease(Math.max(0, (t - 0.08) / 0.92), 3.2);
    const [l, r] = right ? [back, front] : [front, back];
    const x = from.x + (to.x - from.x) * l;
    const end = from.x + from.w + (to.x + to.w - from.x - from.w) * r;
    const w = Math.max(8, end - x);
    const loose = Math.max(0, w / (from.w + (to.w - from.w) * front) - 1);
    const h = (from.h + (to.h - from.h) * front) * (1 - 0.2 * Math.min(1, loose));
    const y = from.y + (to.y - from.y) * front + (to.h - h) / 2;
    const round = Math.min(w, h) / 2;
    return {
      transform: `translate(${x}px, ${y}px) scale(${w / to.w}, ${h / to.h})`,
      borderRadius: `${(round * to.w) / w}px / ${(round * to.h) / h}px`,
    };
  });
}

/** Moves one lens between the controls of a glass group. */
export function useGlide(group: RefObject<HTMLElement | null>, current: number | null | undefined) {
  const drop = useRef<HTMLSpanElement>(null);
  const motion = useRef<Animation>(null);

  useEffect(() => {
    const el = drop.current!;
    const item = group.current!.querySelectorAll<HTMLElement>('a, button')[current ?? -1];
    const home = group.current!.getBoundingClientRect();
    const was = el.getBoundingClientRect();
    const from = el.hasAttribute('data-on') && was.width ? { x: was.left - home.left, y: was.top - home.top, w: was.width, h: was.height } : null;
    el.toggleAttribute('data-on', !!item);
    if (!item) return;

    const rest = () => {
      el.style.width = `${item.offsetWidth}px`;
      el.style.height = `${item.offsetHeight}px`;
      el.style.transform = `translate(${item.offsetLeft}px, ${item.offsetTop}px)`;
    };
    motion.current?.cancel();
    rest();
    if (from && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const to = { x: item.offsetLeft, y: item.offsetTop, w: item.offsetWidth, h: item.offsetHeight };
      motion.current = el.animate(pour(from, to), { duration: TIME });
    }
    const sizes = new ResizeObserver(rest);
    sizes.observe(group.current!);
    sizes.observe(item);
    return () => sizes.disconnect();
  }, [group, current]);

  return drop;
}
