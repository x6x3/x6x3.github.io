import { useEffect, useRef } from 'react';
import { releases, type Release } from './content/public';
import { Field } from './field/Field';
import { About } from './ui/About';
import { Footer } from './ui/Footer';
import { Header } from './ui/Header';
import { Hero } from './ui/Hero';
import { Practice } from './ui/Practice';
import { useAnchors } from './ui/useAnchors';
import { Work } from './ui/Work';

export function App({ items = releases }: { items?: Release[] }) {
  const page = useRef<HTMLDivElement>(null);
  const hasWork = items.length > 0;

  useAnchors();

  useEffect(() => {
    let stop: (() => void) | undefined;
    let left = false;
    import('./motion/reveal').then(
      ({ reveal }) => {
        if (!left) stop = reveal(page.current!);
      },
      () => {},
    );
    return () => {
      left = true;
      stop?.();
    };
  }, []);

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Field />
      <Header hasWork={hasWork} />
      <div ref={page} className="page">
        <main id="main" tabIndex={-1}>
          <Hero />
          <About />
          <Practice />
          {hasWork && <Work items={items} />}
        </main>
        <Footer />
      </div>
    </>
  );
}
