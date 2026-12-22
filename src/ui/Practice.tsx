import { useCallback, useEffect, useRef, useState } from 'react';
import { practice } from '../content/public';
import { Figure } from '../scene/Figure';
import { GlassGroup } from './Glass';

export function Practice() {
  const section = useRef<HTMLElement>(null);
  const [live, setLive] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [stage, setStage] = useState<number | null>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) setSelected(null);
    });
    observer.observe(section.current!);
    return () => observer.disconnect();
  }, []);

  const onLive = useCallback((next: boolean) => {
    setLive(next);
    if (!next) {
      setSelected(null);
      setStage(null);
    }
  }, []);

  const active = selected === null ? stage : practice.findIndex((step) => step.pose === selected);

  return (
    <section ref={section} id="practice" className="practice" aria-labelledby="practice-heading">
      <div className="practice-grid shell">
        <h2 id="practice-heading">How I read software</h2>
        <figure className="practice-art">
          <Figure slot="practice" track={section} selected={selected} onLive={onLive} onStage={setStage} />
          <figcaption>Illustration</figcaption>
          {live && (
            <GlassGroup className="pose-buttons" role="group" aria-label="Pose of the illustration">
              {practice.map(({ title, pose }) => (
                <button key={title} type="button" aria-pressed={selected === pose} onClick={() => setSelected(pose)}>
                  <span className="press">{title}</span>
                </button>
              ))}
            </GlassGroup>
          )}
        </figure>
        <div className="steps" data-tracking={active === null ? undefined : ''}>
          {practice.map(({ title, text }, i) => (
            <div key={title} className="step" data-active={active === i ? '' : undefined}>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
