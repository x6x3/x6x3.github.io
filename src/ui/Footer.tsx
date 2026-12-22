import { handle, links } from '../content/public';
import { GlassLink } from './Glass';

export function Footer() {
  return (
    <footer className="site-footer shell">
      <GlassLink href={links.github}>
        Code on GitHub <span className="handle">{handle}</span>
      </GlassLink>
    </footer>
  );
}
