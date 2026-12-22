import { useEffect, useState } from 'react';
import { links, name, profession } from '../content/public';
import { Figure } from '../scene/Figure';
import { GlassButton } from './Glass';

const [first, surname] = name.split(' ');

export function Hero() {
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => setReady(true), []);

  const onLive = (live: boolean) => {
    setReady(live);
    if (!live) setOpen(false);
  };

  return (
    <section className="hero shell">
      <div className="hero-copy" data-calm>
        <h1>
          <span className="mask">
            <span className="rise">{first}</span>
          </span>{' '}
          <span className="mask">
            <span className="rise">{surname}</span>
          </span>
        </h1>
        <p className="profession">{profession}</p>
        <p className="hero-links">
          <a className="text-link" href="#practice">
            How I work
          </a>
          <a className="text-link quiet" href={links.github}>
            GitHub
          </a>
        </p>
      </div>
      <div className="hero-art">
        <Figure slot="hero" open={open} onLive={onLive} />
        <div className="layers">
          {ready && (
            <GlassButton onClick={() => setOpen(!open)}>
              <span className="swap" data-open={open || undefined}>
                <span aria-hidden={open}>Open the layers</span>
                <span aria-hidden={!open}>Close the layers</span>
              </span>
            </GlassButton>
          )}
        </div>
      </div>
    </section>
  );
}
