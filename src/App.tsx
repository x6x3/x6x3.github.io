import { releases, type Release } from './content/public';
import { Field } from './field/Field';
import { Hero } from './hero/Hero';
import { Languages } from './story/Languages';
import { Reading } from './story/Reading';
import { About } from './ui/About';
import { Footer } from './ui/Footer';
import { Header } from './ui/Header';
import { useAnchors } from './ui/useAnchors';
import { Work } from './work/Work';

export function App({ items = releases }: { items?: Release[] }) {
  const hasWork = items.length > 0;

  useAnchors();

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Field />
      <Header hasWork={hasWork} />
      <div className="page">
        <main id="main" tabIndex={-1}>
          <Hero hasWork={hasWork} />
          <About />
          <Languages />
          <Reading />
          {hasWork && <Work items={items} />}
        </main>
        <Footer />
      </div>
    </>
  );
}
