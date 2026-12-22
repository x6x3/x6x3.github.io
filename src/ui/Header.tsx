import { useRef } from 'react';
import { handle, links } from '../content/public';
import { GlassGroup, GlassLink } from '../glass';
import { WAVE } from '../mark/geometry';
import { Person } from '../mark/Person';
import { useHeader } from './useHeader';
import { useReading } from './useReading';
import { useWave } from './useWave';

const sections = [
  { id: 'about', label: 'About', covers: ['about'] },
  { id: 'languages', label: 'How I work', covers: ['languages', 'practice'] },
  { id: 'work', label: 'Work', covers: ['work'] },
];
const order = sections.flatMap(({ covers }) => covers);

export function Header({ hasWork }: { hasWork: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const [figure, wave] = useWave(WAVE);
  const reached = useReading(
    () => order.map((id) => document.getElementById(id)).filter((el) => el !== null),
    () => innerHeight * 0.45,
  );
  const current = reached === null || reached < 0 ? null : sections.findIndex(({ covers }) => covers.includes(order[reached]));
  useHeader(ref);

  return (
    <header ref={ref} className="site-header">
      <div className="site-bar shell">
        <GlassLink
          small
          href="/"
          aria-label={`${handle}, home`}
          onPointerEnter={(e) => e.pointerType === 'mouse' && wave()}
          onFocus={(e) => e.target.matches(':focus-visible') && wave()}
        >
          <Person ref={figure} pose={WAVE} />
          <span translate="no">{handle}</span>
        </GlassLink>
        <GlassGroup as="nav" className="site-nav" aria-label="Main" current={current}>
          {sections.slice(0, hasWork ? 3 : 2).map(({ id, label }, i) => (
            <a key={id} href={`#${id}`} aria-current={current === i ? 'true' : undefined}>
              <span className="press">{label}</span>
            </a>
          ))}
          <a className="wide" href={links.github}>
            <span className="press">GitHub</span>
          </a>
        </GlassGroup>
      </div>
    </header>
  );
}
