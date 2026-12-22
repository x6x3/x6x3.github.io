import { useEffect } from 'react';
import { handle, links } from '../content/public';
import { GlassLink } from '../glass';
import { SIT } from '../mark/poses';
import { Person } from '../mark/Person';
import { Icon } from './Icon';
import { useWave } from './useWave';

const seated = { dip: 0.2, back: 22, legs: 9 };

export function Footer() {
  const [figure, wave] = useWave(SIT, seated);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([{ isIntersecting }]) => {
        if (!isIntersecting) return;
        observer.disconnect();
        wave();
      },
      { threshold: 1 },
    );
    observer.observe(figure.current!);
    return () => observer.disconnect();
  }, [figure, wave]);

  return (
    <footer className="site-footer shell">
      <div className="gather" data-gather aria-hidden="true" />
      <div className="closing" data-calm>
        <div className="seat">
          <Person ref={figure} pose={SIT} weight={23} className="sitter" />
          <GlassLink href={links.github}>
            <Icon name="branch" />
            <span>
              Code on GitHub <span className="handle" translate="no">{handle}</span>
            </span>
          </GlassLink>
        </div>
        <a className="text-link quiet" href="#main">
          Back to top
          <Icon name="top" />
        </a>
      </div>
    </footer>
  );
}
