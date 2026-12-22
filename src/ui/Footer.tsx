import { useEffect } from 'react';
import { handle, links } from '../content/public';
import { GlassLink } from '../glass';
import { SIT } from '../mark/poses';
import { Person } from '../mark/Person';
import { Icon } from './Icon';
import { useWave } from './useWave';

export function Footer() {
  const [figure, wave] = useWave(SIT);

  // Once his moves are here he is not seated yet: he comes down when the button is in view.
  useEffect(() => {
    const person = figure.current!;
    let left = false;
    const observer = new IntersectionObserver(
      ([{ isIntersecting }]) => {
        if (!isIntersecting) return;
        observer.disconnect();
        if (person.style.visibility) person.animate({ opacity: [0, 1] }, 90);
        person.style.visibility = '';
        wave();
      },
      { threshold: 0.6 },
    );
    import('../mark/moves').then(() => {
      if (left || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      if (person.getBoundingClientRect().top > innerHeight) person.style.visibility = 'hidden';
      observer.observe(person);
    }, () => {});
    return () => {
      left = true;
      person.style.visibility = '';
      observer.disconnect();
    };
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
