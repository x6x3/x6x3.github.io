import { useEffect, type RefObject } from 'react';

const saveData = () => (navigator as { connection?: { saveData?: boolean } }).connection?.saveData === true;

function whenIdle(run: () => void) {
  const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(run, { timeout: 800 }) : setTimeout(run, 100));
  if (document.readyState === 'complete') idle();
  else addEventListener('load', idle, { once: true });
}

export function useLive(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const plain = matchMedia('(prefers-reduced-motion: reduce), (prefers-contrast: more), (forced-colors: active)');
    let run = 0;
    let stop: (() => void) | undefined;

    const start = () => {
      const turn = ++run;
      stop?.();
      stop = undefined;
      if (plain.matches || saveData()) return;
      whenIdle(async () => {
        const live = turn === run && (await import('./live').catch(() => null));
        if (!live || turn !== run) return;
        const hero = ref.current!;
        const [copy, box, still, host] = ['.hero-copy', '.hero-figure', '.hero-still', '.hero-live'].map((s) => hero.querySelector<HTMLElement>(s)!);
        stop = live.mountLive({ hero, copy, box, still, host });
      });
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
