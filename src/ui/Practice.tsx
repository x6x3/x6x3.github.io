import { useCallback, useEffect, useRef, useState } from 'react';
import { practice } from '../content/public';
import type { Leader } from '../motion/leader';
import { Figure, type PlateFrame } from '../scene/Figure';
import { GlassGroup } from './Glass';
import { useReading } from './useReading';

export function Practice() {
  const steps = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLSpanElement>(null);
  const line = useRef<SVGSVGElement>(null);
  const leader = useRef<Leader>(null);
  const frame = useRef<PlateFrame>(null);
  const [live, setLive] = useState(false);
  const [follows, setFollows] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);

  const reading = useReading(
    () => steps.current?.querySelectorAll('.step'),
    () => steps.current!.offsetHeight / 6 - track.current!.offsetTop,
  );
  const active = selected ?? (reading === null ? null : Math.max(0, reading));
  const shown = selected ?? (follows ? active : null);
  const aimed = useRef(shown);

  useEffect(() => setSelected(null), [reading]);

  useEffect(() => {
    aimed.current = shown;
    leader.current?.aim(shown);
  }, [shown]);

  useEffect(() => {
    if (!live) return;
    let left = false;
    import('../motion/leader').then(
      ({ createLeader }) => {
        if (left) return;
        leader.current = createLeader(line.current!, steps.current!.querySelectorAll('h3'));
        leader.current.aim(aimed.current);
        if (frame.current) leader.current.frame(frame.current);
      },
      () => {},
    );
    return () => {
      left = true;
      leader.current?.dispose();
      leader.current = null;
    };
  }, [live]);

  const onFrame = useCallback((next: PlateFrame) => {
    frame.current = next;
    leader.current?.frame(next);
  }, []);
  const onStage = useCallback(() => setFollows(true), []);
  const onLive = useCallback((next: boolean) => {
    setLive(next);
    if (next) return;
    setFollows(false);
    setSelected(null);
  }, []);

  return (
    <section id="practice" className="practice" aria-labelledby="practice-heading">
      <div className="practice-grid shell">
        <h2 id="practice-heading" data-calm data-rise>
          How I read software
        </h2>
        <figure className="practice-art">
          <Figure
            slot="practice"
            track={track}
            selected={selected === null ? null : practice[selected].pose}
            onFrame={onFrame}
            onLive={onLive}
            onStage={onStage}
          />
          <svg ref={line} className="leader" aria-hidden="true">
            <g>
              <path pathLength={1} />
              <circle r={0} />
            </g>
          </svg>
          {live && (
            <GlassGroup className="pose-buttons" role="group" aria-label="Pose of the illustration" current={shown}>
              {practice.map(({ title }, i) => (
                <button key={title} type="button" aria-pressed={shown === i} onClick={() => setSelected(i)}>
                  <span className="press">{title}</span>
                </button>
              ))}
            </GlassGroup>
          )}
          <figcaption>Illustration</figcaption>
        </figure>
        <div ref={steps} className="steps">
          {practice.map(({ title, text, using }, i) => (
            <div key={title} className="step" data-calm data-ahead={active !== null && i > active ? '' : undefined}>
              <h3 data-rise>{title}</h3>
              <p data-settle>{text}</p>
              <p className="using" data-settle>
                {using}
              </p>
            </div>
          ))}
          <span ref={track} className="track" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
