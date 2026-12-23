import { useLayoutEffect, type RefObject } from 'react';

function fits(el: HTMLElement) {
  const [scene, words, frame] = ['.scene', '.views', '.frame'].map((name) => el.querySelector<HTMLElement>(name)!);
  const { paddingTop, paddingBottom, rowGap } = getComputedStyle(scene);
  const stacked = words.offsetTop > frame.offsetTop + frame.offsetHeight / 2 && words.offsetLeft < frame.offsetLeft + 1;
  const room = scene.clientHeight - parseFloat(paddingTop) - parseFloat(paddingBottom);
  return words.offsetHeight + (stacked ? frame.offsetHeight + parseFloat(rowGap) : 0) <= room;
}

export function useStage(ref: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const el = ref.current!;
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    let turn = 0;
    let stop: (() => void) | undefined;
    const rest = () => {
      turn++;
      stop?.();
      stop = undefined;
      delete el.dataset.live;
    };
    const start = async () => {
      rest();
      if (still.matches) return;
      el.dataset.live = '';
      if (!fits(el)) return rest();
      const now = turn;
      const motion = await import('./stage').catch(() => null);
      if (now !== turn) return;
      if (motion) stop = motion.stage(el);
      else rest();
    };
    start();
    const before = el.previousElementSibling ?? el;
    const size = () => `${before.clientWidth} ${before.clientHeight}`;
    let last = size();
    const sizes = new ResizeObserver(() => {
      if (size() === last) return;
      last = size();
      start();
    });
    sizes.observe(before);
    still.addEventListener('change', start);
    return () => {
      rest();
      sizes.disconnect();
      still.removeEventListener('change', start);
    };
  }, [ref]);
}
