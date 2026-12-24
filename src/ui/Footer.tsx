import { useEffect, useRef } from 'react';
import { hndl, lnks } from '../content/public';
import { GLnk } from '../glass';
import { SIT } from '../mark/poses';
import { Prsn } from '../mark/Person';
import { foll } from '../motion/scroll';
import { Icon } from './Icon';
import { useW } from './useWave';

export function Foot() {
  const deep = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const [far, hex] = deep.current!.querySelectorAll('span');
    return foll(deep.current!, () => {
      const y = Math.round(scrollY);
      far.textContent = y.toLocaleString('en');
      hex.textContent = `0x${y.toString(16).padStart(4, '0')}`;
      deep.current!.dataset.on = '';
    }, { from: 1.1, to: 0, lag: 0 });
  }, []);

  const [fig, wave] = useW(SIT);

  useEffect(() => {
    const prsn = fig.current!;
    let left = false;
    const obs = new IntersectionObserver(
      ([{ isIntersecting: seen }]) => {
        if (!seen) return;
        obs.disconnect();
        if (prsn.style.visibility) prsn.animate({ opacity: [0, 1] }, 90);
        prsn.style.visibility = '';
        wave();
      },
      { threshold: 0.6 },
    );
    import('../mark/moves').then(() => {
      if (left || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      if (prsn.getBoundingClientRect().top > innerHeight) prsn.style.visibility = 'hidden';
      obs.observe(prsn);
    }, () => {});
    return () => {
      left = true;
      prsn.style.visibility = '';
      obs.disconnect();
    };
  }, [fig, wave]);

  return (
    <footer className="site-footer shell">
      <div className="gather" data-gather aria-hidden="true" />
      <div className="closing" data-calm>
        <div className="seat">
          <Prsn ref={fig} pose={SIT} wt={23} cls="sitter" />
          <GLnk href={lnks.hub}>
            <Icon name="brch" />
            <span>
              Code on GitHub <span className="handle" translate="no">{hndl}</span>
            </span>
          </GLnk>
        </div>
        <p ref={deep} className="deep-line">
          You are <span>0</span> pixels down. I would say <span className="spot" translate="no">0x0000</span>.
        </p>
        <a className="text-link quiet" href="#main">
          Back to top
          <Icon name="top" />
        </a>
      </div>
    </footer>
  );
}
