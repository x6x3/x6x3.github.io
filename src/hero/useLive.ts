import { useEffect, type RefObject } from 'react';
import { setd } from './first';

const save = () => (navigator as { connection?: { saveData?: boolean } }).connection?.saveData === true;

const idle = (run: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(run, { timeout: 60 }) : setTimeout(run, 30));

const picd = (img: HTMLImageElement) =>
  img.complete ? Promise.resolve() : new Promise<void>((done) => {
    for (const type of ['load', 'error']) img.addEventListener(type, () => done(), { once: true });
  });

export function useL(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const flat = matchMedia('(prefers-reduced-motion: reduce), (prefers-contrast: more), (forced-colors: active)');
    let run = 0;
    let stop: (() => void) | undefined;

    const strt = () => {
      const turn = ++run;
      stop?.();
      stop = undefined;
      if (flat.matches || save()) return setd();
      const code = import('./live');
      picd(ref.current!.querySelector('img')!).then(() => code).then((live) => idle(() => {
        if (turn !== run) return;
        const hero = ref.current!;
        const [copy, box, rest, host] = ['.hero-copy', '.hero-figure', '.hero-still', '.hero-live'].map((s) => hero.querySelector<HTMLElement>(s)!);
        stop = live.mnlv({ hero, copy, box, rest, host });
      }), setd);
    };

    strt();
    flat.addEventListener('change', strt);
    return () => {
      run++;
      stop?.();
      flat.removeEventListener('change', strt);
    };
  }, [ref]);
}
