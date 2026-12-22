import { useEffect, useRef, type RefObject } from 'react';

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

/** Moves one highlight between the controls of a glass group. */
export function useGlide(group: RefObject<HTMLElement | null>, current: number | null | undefined) {
  const thumb = useRef<HTMLSpanElement>(null);
  const motion = useRef<Animation>(null);

  useEffect(() => {
    const el = thumb.current;
    if (!el) return;
    const item = group.current!.querySelectorAll<HTMLElement>('a, button')[current ?? -1];
    const from = el.hasAttribute('data-on') ? el.getBoundingClientRect() : null;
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
      const to = el.getBoundingClientRect();
      const x = item.offsetLeft + from.left - to.left;
      const y = item.offsetTop + from.top - to.top;
      motion.current = el.animate(
        [{ transform: `translate(${x}px, ${y}px) scaleX(${from.width / to.width})` }, { transform: el.style.transform }],
        { duration: 480, easing: EASE },
      );
    }
    const sizes = new ResizeObserver(rest);
    sizes.observe(group.current!);
    sizes.observe(item);
    return () => sizes.disconnect();
  }, [group, current]);

  return thumb;
}
