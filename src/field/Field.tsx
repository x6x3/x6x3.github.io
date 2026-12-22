import { useEffect, useRef } from 'react';
import { figure } from '../hero/first';
import './field.css';

const saveData = () => (navigator as { connection?: { saveData?: boolean } }).connection?.saveData === true;

function whenIdle(run: () => void) {
  const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(run, { timeout: 2000 }) : setTimeout(run, 300));
  if (document.readyState === 'complete') idle();
  else addEventListener('load', idle, { once: true });
}

export function Field() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const plain = matchMedia('(forced-colors: active), (prefers-contrast: more)');
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    let run = 0;
    let stop: (() => void) | undefined;

    const start = () => {
      const turn = ++run;
      stop?.();
      stop = undefined;
      if (plain.matches || saveData()) return;
      whenIdle(async () => {
        await Promise.race([figure, new Promise((late) => setTimeout(late, 3000))]);
        if (turn !== run) return;
        const layer = await import('./layer').catch(() => null);
        if (layer && turn === run) stop = layer.mountLayer(root.current!, still.matches);
      });
    };

    start();
    plain.addEventListener('change', start);
    still.addEventListener('change', start);
    return () => {
      run++;
      stop?.();
      plain.removeEventListener('change', start);
      still.removeEventListener('change', start);
    };
  }, []);

  return <div ref={root} className="field" aria-hidden="true" />;
}
