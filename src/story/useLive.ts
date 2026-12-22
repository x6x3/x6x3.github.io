import { useEffect, type RefObject } from 'react';
import { notePlace, returnToPlace } from './place';

let motion: Promise<typeof import('./motion')> | undefined;

/** In em too, so that larger browser text gets the flowing form as soon as a held scene would run out of room. */
const PIN = '(min-width: 1000px) and (min-height: 700px) and (min-width: 60em) and (min-height: 40em)';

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
    const paper = matchMedia('print');
    let printing = false;
    let stop: (() => void) | undefined;
    let build: ((root: HTMLElement, pinned: boolean) => () => void) | undefined;
    let left = false;
    let timer = 0;
    let size = '';

    const measure = () => `${root.clientWidth}${pin.matches ? ` ${innerHeight}` : ''}`;
    const start = () => set(still.matches || paper.matches || printing ? undefined : pin.matches ? 'pin' : 'flow');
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

    const print = (on: boolean) => () => {
      printing = on;
      start();
    };
    const [before, after] = [print(true), print(false)];

    // One promise, so the sections start in page order: the second takes the bytes over from the first.
    motion ??= import('./motion');
    motion.then((ready) => {
      build = ready[part];
      start();
      if (part === 'reading') returnToPlace();
    }, () => {});
    const forget = part === 'reading' ? notePlace() : undefined;
    addEventListener('resize', resize);
    addEventListener('beforeprint', before);
    addEventListener('afterprint', after);
    paper.addEventListener('change', start);
    pin.addEventListener('change', start);
    still.addEventListener('change', start);
    return () => {
      left = true;
      forget?.();
      clearTimeout(timer);
      stop?.();
      delete root.dataset.live;
      removeEventListener('resize', resize);
      removeEventListener('beforeprint', before);
      removeEventListener('afterprint', after);
      paper.removeEventListener('change', start);
      pin.removeEventListener('change', start);
      still.removeEventListener('change', start);
    };
  }, [ref, part]);
}
