import { useEffect, useRef } from 'react';
import { fig } from '../hero/first';
import './field.css';

const save = () => (navigator as { connection?: { saveData?: boolean } }).connection?.saveData === true;

function whid(run: () => void) {
  const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(run, { timeout: 2000 }) : setTimeout(run, 300));
  if (document.readyState === 'complete') idle();
  else addEventListener('load', idle, { once: true });
}

export function Fld() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const flat = matchMedia('(forced-colors: active), (prefers-contrast: more)');
    const rest = matchMedia('(prefers-reduced-motion: reduce)');
    let run = 0;
    let stop: (() => void) | undefined;

    const strt = () => {
      const turn = ++run;
      stop?.();
      stop = undefined;
      if (flat.matches || save()) return;
      whid(async () => {
        await Promise.race([fig, new Promise((late) => setTimeout(late, 3000))]);
        if (turn !== run) return;
        const layr = await import('./layer').catch(() => null);
        if (layr && turn === run) stop = layr.mntl(root.current!, rest.matches);
      });
    };

    strt();
    flat.addEventListener('change', strt);
    rest.addEventListener('change', strt);
    return () => {
      run++;
      stop?.();
      flat.removeEventListener('change', strt);
      rest.removeEventListener('change', strt);
    };
  }, []);

  return <div ref={root} className="field" aria-hidden="true" />;
}
