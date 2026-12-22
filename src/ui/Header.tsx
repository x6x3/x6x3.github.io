import { useRef } from 'react';
import { handle, links } from '../content/public';
import { GlassGroup } from './Glass';
import { useHeader } from './useHeader';
import { useReading } from './useReading';

const sections = [
  { id: 'about', label: 'About' },
  { id: 'practice', label: 'How I work' },
  { id: 'work', label: 'Work' },
];

export function Header({ hasWork }: { hasWork: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const section = useReading(
    () => document.getElementById('main')?.children,
    () => innerHeight * 0.45,
  );
  useHeader(ref, section);
  const current = section && section > 0 ? section - 1 : null;

  return (
    <header ref={ref} className="site-header">
      <div className="site-bar shell">
        <a className="home" href="/" aria-label={`${handle}, home`}>
          {handle}
        </a>
        <GlassGroup as="nav" className="site-nav" aria-label="Main" current={current}>
          {sections.slice(0, hasWork ? 3 : 2).map(({ id, label }, i) => (
            <a key={id} href={`#${id}`} aria-current={current === i ? 'true' : undefined}>
              <span className="press">{label}</span>
            </a>
          ))}
          <a href={links.github}>
            <span className="press">GitHub</span>
          </a>
        </GlassGroup>
      </div>
    </header>
  );
}
