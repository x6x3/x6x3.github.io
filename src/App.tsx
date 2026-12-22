import { releases, type Release } from './content/public';
import { About } from './ui/About';
import { Footer } from './ui/Footer';
import { Header } from './ui/Header';
import { Hero } from './ui/Hero';
import { Practice } from './ui/Practice';
import { Work } from './ui/Work';

export function App({ items = releases }: { items?: Release[] }) {
  const hasWork = items.length > 0;
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Header hasWork={hasWork} />
      <main id="main" tabIndex={-1}>
        <Hero />
        <About />
        <Practice />
        {hasWork && <Work items={items} />}
      </main>
      <Footer />
    </>
  );
}
