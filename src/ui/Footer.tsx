import { handle, links } from '../content/public';
import { GlassLink } from './Glass';

export function Footer() {
  return (
    <footer className="site-footer shell">
      <div className="closing" data-calm data-settle="last">
        <GlassLink href={links.github}>
          Code on GitHub <span className="handle">{handle}</span>
        </GlassLink>
        <a className="text-link quiet" href="#main">
          Back to top
        </a>
      </div>
    </footer>
  );
}
