import { useEffect, useRef } from 'react';
import { biography, languages, lead } from '../content/public';
import { Icon } from './Icon';
import { Prose } from './Prose';
import { useReading } from './useReading';
import { Watch } from './Watch';

export function About() {
  const head = useRef<HTMLHeadingElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const at = useReading(
    () => body.current?.querySelectorAll('p'),
    () => innerHeight * 0.72,
  );

  useEffect(() => {
    let stop: (() => void) | undefined;
    let left = false;
    import('../motion/decode').then(
      ({ decode }) => {
        if (!left) stop = decode(head.current!);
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
          {biography.map((text, i) => (
            <p key={text} data-ahead={at !== null && i > at ? '' : undefined}>
              {text}
            </p>
          ))}
        </div>
        <Watch root={root} body={body} />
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
