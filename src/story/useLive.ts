import { useEffect, type RefObject } from 'react';
import { ntpl, back } from './place';

let move: Promise<typeof import('./motion')> | undefined;

const PIN = '(min-width: 1000px) and (min-height: 700px) and (min-width: 60em) and (min-height: 40em)';

function hold(root: HTMLElement, chg: () => void) {
  const page = document.documentElement;
  const down = [root, ...document.querySelectorAll<HTMLElement>('main > *, footer')].filter(
    (el) => el === root || root.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING,
  );
  const near = down.filter((el) => el.getBoundingClientRect().top <= innerHeight * 0.4).at(-1);
  const prev = near?.getBoundingClientRect().top ?? 0;
  const tied = near && location.hash === `#${near.id}` && Math.abs(prev) < innerHeight * 0.4;
  page.style.overflowAnchor = 'none';
  chg();
  if (tied) near.scrollIntoView({ behavior: 'instant' });
  else if (near) scrollBy({ top: near.getBoundingClientRect().top - prev, behavior: 'instant' });
  requestAnimationFrame(() => requestAnimationFrame(() => page.style.removeProperty('overflow-anchor')));
}

export function useL(ref: RefObject<HTMLElement | null>, part: 'lng' | 'read') {
  useEffect(() => {
    const root = ref.current!;
    const rest = matchMedia('(prefers-reduced-motion: reduce)');
    const pin = matchMedia(PIN);
    const papr = matchMedia('print');
    let prnt = false;
    let stop: (() => void) | undefined;
    let make: ((root: HTMLElement, pin: boolean) => () => void) | undefined;
    let left = false;
    let tmr = 0;
    let size = '';

    const meas = () => `${root.clientWidth}${pin.matches ? ` ${innerHeight}` : ''}`;
    const strt = () => set(rest.matches || papr.matches || prnt ? undefined : pin.matches ? 'pin' : 'flow');
    const set = (mode?: 'pin' | 'flow') => {
      if (left || !make) return;
      stop?.();
      stop = undefined;
      size = meas();
      if (root.dataset.live !== mode) {
        hold(root, () => {
          if (mode) root.dataset.live = mode;
          else delete root.dataset.live;
        });
      }
      if (mode) stop = make(root, pin.matches);
    };
    const fit = () => {
      clearTimeout(tmr);
      tmr = window.setTimeout(() => size !== meas() && strt(), 120);
    };

    const prn = (on: boolean) => () => {
      prnt = on;
      strt();
    };
    const [prev, next] = [prn(true), prn(false)];

    move ??= import('./motion');
    move.then((rdy) => {
      make = rdy[part];
      strt();
      if (part === 'read') back();
    }, () => {});
    const drop = part === 'read' ? ntpl() : undefined;
    addEventListener('resize', fit);
    addEventListener('beforeprint', prev);
    addEventListener('afterprint', next);
    papr.addEventListener('change', strt);
    pin.addEventListener('change', strt);
    rest.addEventListener('change', strt);
    return () => {
      left = true;
      drop?.();
      clearTimeout(tmr);
      stop?.();
      delete root.dataset.live;
      removeEventListener('resize', fit);
      removeEventListener('beforeprint', prev);
      removeEventListener('afterprint', next);
      papr.removeEventListener('change', strt);
      pin.removeEventListener('change', strt);
      rest.removeEventListener('change', strt);
    };
  }, [ref, part]);
}
