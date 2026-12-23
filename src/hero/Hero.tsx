import { useRef } from 'react';
import { lnks, name, prof } from '../content/public';
import { useL } from './useLive';
import './hero.css';

const [head, snam] = name.split(' ');
const ALT =
  'A figure made of clear glass, waving: a zero for its head and an x for its body. It stands in front of a wall of hexadecimal bytes, and through the glass the same bytes read as words.';

const WIDE = '(min-width: 900px) and (min-height: 541px)';
const crps = { wide: { ws: [900, 1800], sizes: 'min(1120px, 60vw)' }, thin: { ws: [560, 1120, 1680], sizes: 'min(136vw, 61vh)' } };
const art = (crop: keyof typeof crps, type: string) => ({
  srcSet: crps[crop].ws.map((w) => `${import.meta.env.BASE_URL}hero/${crop}-${w}.${type} ${w}w`).join(', '),
  sizes: crps[crop].sizes,
});

export function Hero({ work }: { work: boolean }) {
  const root = useRef<HTMLElement>(null);
  useL(root);

  return (
    <section ref={root} className="hero shell">
      <div className="hero-copy" data-calm>
        <h1>
          <span className="mask">
            <span className="rise">{head}</span>
          </span>{' '}
          <span className="mask">
            <span className="rise">{snam}</span>
          </span>
        </h1>
        <p className="profession">{prof}</p>
        <p className="hero-links">
          <a className="text-link" href="#languages">
            How I work
          </a>
          <a className="text-link quiet" href={work ? '#work' : lnks.hub}>
            {work ? 'Work' : 'GitHub'}
          </a>
        </p>
      </div>
      <div className="hero-art">
        <div className="hero-figure">
          <picture className="hero-still">
            <source media={WIDE} type="image/avif" {...art('wide', 'avif')} />
            <source media={WIDE} type="image/webp" {...art('wide', 'webp')} />
            <source type="image/avif" {...art('thin', 'avif')} />
            <img
              src={`${import.meta.env.BASE_URL}hero/thin-1120.webp`}
              {...art('thin', 'webp')}
              width={1120}
              height={840}
              alt={ALT}
              fetchPriority="high"
              decoding="async"
            />
          </picture>
        </div>
      </div>
      <div className="hero-live" aria-hidden="true" />
    </section>
  );
}
