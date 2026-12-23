import { rels, type Rel } from './content/public';
import { Fld } from './field/Field';
import { Hero } from './hero/Hero';
import { Lngs } from './story/Languages';
import { Read } from './story/Reading';
import { Bio } from './ui/About';
import { Foot } from './ui/Footer';
import { Head } from './ui/Header';
import { useA } from './ui/useAnchors';
import { Work } from './work/Work';

export function App({ list = rels }: { list?: Rel[] }) {
  const work = list.length > 0;

  useA();

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Fld />
      <Head work={work} />
      <div className="page">
        <main id="main" tabIndex={-1}>
          <Hero work={work} />
          <Bio />
          <Lngs />
          <Read />
          {work && <Work list={list} />}
        </main>
        <Foot />
      </div>
    </>
  );
}
