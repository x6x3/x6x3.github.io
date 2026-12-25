import { useLayoutEffect, useRef } from 'react';
import { KEYS, call, lays } from '../content/lock';
import type { Rel } from '../content/project';
import { GLnk } from '../glass';
import { Tile } from './Parts';

const tags = [
  ...lays.map(({ name, addr, x, y, w, h, z }) => ({ name, addr, side: name === 'KeypadView', at: name === 'KeypadView' ? [x, y + h, z] : [x + w, y + h / 2, z] })),
  { name: KEYS.name, addr: '0x101667460', side: false, at: [KEYS.x + KEYS.at * 3 + KEYS.size, KEYS.y + KEYS.size / 2, 2] },
  { name: call.name, addr: call.addr, side: true, at: [30, 940, -1] },
];

export function Hexa({ slug, ttl: titl, sent: sntn, mark, site, vws: view }: Rel) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current!;
    let stop: (() => void) | undefined;
    let turn = 0;
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    const strt = () => {
      const now = ++turn;
      stop?.();
      stop = undefined;
      delete el.dataset.live;
      if (innerHeight < 500) return;
      el.dataset.live = calm.matches ? 'rest' : '';
      import('./take').then(
        ({ take }) => {
          if (now === turn) stop = take(el);
        },
        () => delete el.dataset.live,
      );
    };
    strt();
    calm.addEventListener('change', strt);
    return () => {
      turn++;
      stop?.();
      calm.removeEventListener('change', strt);
    };
  }, []);

  const [{ src, alt, w: wdth, h: hght }] = view!;
  return (
    <article id={`work-${slug}`} className="hexa-work" aria-labelledby={`work-${slug}-title`}>
      <div ref={ref} className="hexa">
        <div className="hexa-pin">
          <div className="hexa-copy" data-calm>
            <div className="named">
              {mark && <Tile mark={mark} />}
              <h3 translate="no" id={`work-${slug}-title`}>{titl}</h3>
            </div>
            <p>{sntn}</p>
            <GLnk href={site!} sm>Get it for your iPhone</GLnk>
          </div>
          <div className="hexa-slot">
            <picture>
              <source srcSet={`${src}.avif`} type="image/avif" />
              <img src={`${src}.webp`} alt={alt} width={wdth} height={hght} loading="lazy" decoding="async" />
            </picture>
          </div>
          <div className="hexa-tags" aria-hidden="true" translate="no">
            {tags.map(({ name, addr, side, at }) => (
              <span key={name} className="tag" data-side={side || undefined} data-at={at.join(' ')}>
                {name} <i>{addr}</i>
              </span>
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}
