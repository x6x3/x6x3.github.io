import { useEffect, useRef } from 'react';
import { bio, lngs, lead } from '../content/public';
import { Icon } from './Icon';
import { Pros } from './Prose';
import { useD } from './useReading';
import { Wtch } from './Watch';

export function Bio() {
  const head = useRef<HTMLHeadingElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const at = useD(
    () => body.current?.querySelectorAll('p'),
    () => innerHeight * 0.72,
  );

  useEffect(() => {
    let stop: (() => void) | undefined;
    let left = false;
    import('../motion/decode').then(
      ({ dec: dcd }) => {
        if (!left) stop = dcd(head.current!);
      },
      () => {},
    );
    return () => {
      left = true;
      stop?.();
    };
  }, []);

  return (
    <section id="about" className="about shell" aria-labelledby="about-heading">
      <div className="lead">
        <h2 ref={head} id="about-heading" data-calm>
          {lead}
        </h2>
      </div>
      <div ref={root} className="prose">
        <div ref={body} className="words" data-calm>
          {bio.map((text, i) => (
            <p key={text} data-ahead={at !== null && i > at ? '' : undefined}>
              {text}
            </p>
          ))}
        </div>
        <Wtch root={root} body={body} />
      </div>
      <p className="platforms" data-calm>
        <span className="icons">
          <Icon name="phon" />
          <Icon name="tabl" />
          <Icon name="lap" />
          <Icon name="term" />
        </span>
        <span>
          <Pros>{lngs}</Pros>
        </span>
      </p>
    </section>
  );
}
