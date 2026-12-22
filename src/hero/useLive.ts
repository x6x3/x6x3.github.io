import { useEffect, type RefObject } from 'react';
import { settled } from './first';

const saveData = () => (navigator as { connection?: { saveData?: boolean } }).connection?.saveData === true;

const whenIdle = (run: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(run, { timeout: 60 }) : setTimeout(run, 30));

/** The still picture goes first on a slow line. */
const pictured = (img: HTMLImageElement) =>
  img.complete ? Promise.resolve() : new Promise<void>((done) => {
    for (const type of ['load', 'error']) img.addEventListener(type, () => done(), { once: true });
  });

export function useLive(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const plain = matchMedia('(prefers-reduced-motion: reduce), (prefers-contrast: more), (forced-colors: active)');
    let run = 0;
    let stop: (() => void) | undefined;

    const start = () => {
      const turn = ++run;
      stop?.();
      stop = undefined;
      if (plain.matches || saveData()) return settled();
      const code = import('./live');
      pictured(ref.current!.querySelector('img')!).then(() => code).then((live) => whenIdle(() => {
        if (turn !== run) return;
        const hero = ref.current!;
        const [copy, box, still, host] = ['.hero-copy', '.hero-figure', '.hero-still', '.hero-live'].map((s) => hero.querySelector<HTMLElement>(s)!);
        stop = live.mountLive({ hero, copy, box, still, host });
      }), settled);
    };

    start();
    plain.addEventListener('change', start);
    return () => {
      run++;
      stop?.();
      plain.removeEventListener('change', start);
    };
  }, [ref]);
}
