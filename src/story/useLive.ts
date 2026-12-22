import { useEffect, type RefObject } from 'react';

let motion: Promise<typeof import('./motion')> | undefined;

const PIN = '(min-width: 1000px) and (min-height: 700px)';

/** Changes the layout without moving what is being read. */
function hold(root: HTMLElement, change: () => void) {
  const page = document.documentElement;
  const below = [root, ...document.querySelectorAll<HTMLElement>('main > *, footer')].filter(
    (el) => el === root || root.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING,
  );
  const near = below.filter((el) => el.getBoundingClientRect().top <= innerHeight * 0.4).at(-1);
  const before = near?.getBoundingClientRect().top ?? 0;
  const anchored = near && location.hash === `#${near.id}` && Math.abs(before) < innerHeight * 0.4;
  page.style.overflowAnchor = 'none';
  change();
  if (anchored) near.scrollIntoView({ behavior: 'instant' });
  else if (near) scrollBy({ top: near.getBoundingClientRect().top - before, behavior: 'instant' });
  requestAnimationFrame(() => requestAnimationFrame(() => page.style.removeProperty('overflow-anchor')));
}

/**
 * Sets a finished section in motion once its code has arrived. Until then, when motion is reduced
 * or when nothing arrives, the section stays as it was written.
 */
export function useLive(ref: RefObject<HTMLElement | null>, part: 'languages' | 'reading') {
  useEffect(() => {
    const root = ref.current!;
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const pin = matchMedia(PIN);
    let stop: (() => void) | undefined;
    let build: ((root: HTMLElement, pinned: boolean) => () => void) | undefined;
    let left = false;
    let timer = 0;
    let size = '';

    const measure = () => `${root.clientWidth}${pin.matches ? ` ${innerHeight}` : ''}`;
    const start = () => set(still.matches ? undefined : pin.matches ? 'pin' : 'flow');
    const rest = () => set(undefined);
    const set = (mode?: 'pin' | 'flow') => {
      if (left || !build) return;
      stop?.();
      stop = undefined;
      size = measure();
      if (root.dataset.live !== mode) {
        hold(root, () => {
          if (mode) root.dataset.live = mode;
          else delete root.dataset.live;
        });
      }
      if (mode) stop = build(root, pin.matches);
    };
    const resize = () => {
      clearTimeout(timer);
      timer = window.setTimeout(() => size !== measure() && start(), 120);
    };

    // One promise, so the sections start in page order: the second takes the bytes over from the first.
    motion ??= import('./motion');
    motion.then((ready) => {
      build = ready[part];
      start();
    }, () => {});
    addEventListener('resize', resize);
    addEventListener('beforeprint', rest);
    addEventListener('afterprint', start);
    pin.addEventListener('change', start);
    still.addEventListener('change', start);
    return () => {
      left = true;
      clearTimeout(timer);
      stop?.();
      delete root.dataset.live;
      removeEventListener('resize', resize);
      removeEventListener('beforeprint', rest);
      removeEventListener('afterprint', start);
      pin.removeEventListener('change', start);
      still.removeEventListener('change', start);
    };
  }, [ref, part]);
}
