import { useRef } from 'react';
import { biography, languages, lead } from '../content/public';
import { useReading } from './useReading';

export function About() {
  const prose = useRef<HTMLDivElement>(null);
  const reached = useReading(
    () => prose.current?.children,
    () => innerHeight * 0.72,
  );

  return (
    <section id="about" className="about shell" aria-labelledby="about-heading">
      <div>
        <h2 id="about-heading" data-calm data-rise>
          {lead}
        </h2>
      </div>
      <div ref={prose} className="prose" data-calm>
        {biography.map((text, i) => (
          <p key={text} data-settle="slide" data-ahead={reached !== null && i > reached ? '' : undefined}>
            {text}
          </p>
        ))}
      </div>
      <p className="languages" data-calm data-settle>
        {languages}
      </p>
    </section>
  );
}
