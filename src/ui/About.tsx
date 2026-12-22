import { useCallback, useEffect, useRef } from 'react';
import { biography, languages, lead } from '../content/public';
import { Icon } from './Icon';
import { Prose } from './Prose';
import { useReading } from './useReading';
import { Watch } from './Watch';

export function About() {
  const heading = useRef<HTMLHeadingElement>(null);
  const prose = useRef<HTMLDivElement>(null);
  const track = useCallback(() => prose.current, []);
  const reached = useReading(
    () => prose.current?.querySelectorAll('p'),
    () => innerHeight * 0.72,
  );

  useEffect(() => {
    let stop: (() => void) | undefined;
    let left = false;
    import('../motion/decode').then(
      ({ decode }) => {
        if (!left) stop = decode(heading.current!);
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
        <h2 ref={heading} id="about-heading" data-calm>
          {lead}
        </h2>
      </div>
      <div ref={prose} className="prose" data-calm>
        {biography.map((text, i) => (
          <p key={text} data-ahead={reached !== null && i > reached ? '' : undefined}>
            {text}
          </p>
        ))}
        <Watch track={track} />
      </div>
      <p className="platforms" data-calm>
        <span className="icons">
          <Icon name="phone" />
          <Icon name="tablet" />
          <Icon name="laptop" />
          <Icon name="terminal" />
        </span>
        <span>
          <Prose>{languages}</Prose>
        </span>
      </p>
    </section>
  );
}
