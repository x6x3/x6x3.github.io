import { handle, links } from '../content/public';
import { GlassGroup } from './Glass';

export function Header({ hasWork }: { hasWork: boolean }) {
  return (
    <header className="site-header">
      <a className="home" href="/" aria-label={`${handle}, home`}>
        {handle}
      </a>
      <GlassGroup as="nav" className="site-nav" aria-label="Main">
        <a className="nav-section" href="#about">
          <span className="press">About</span>
        </a>
        <a className="nav-section" href="#practice">
          <span className="press">How I work</span>
        </a>
        {hasWork && (
          <a className="nav-section" href="#work">
            <span className="press">Work</span>
          </a>
        )}
        <a href={links.github}>
          <span className="press">GitHub</span>
        </a>
      </GlassGroup>
    </header>
  );
}
