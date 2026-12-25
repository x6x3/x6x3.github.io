import type { ReactNode } from 'react';
import { frof, type Rel } from '../content/project';
import { Byts } from './Bytes';
import { Ent } from './Entry';
import { Hexa } from './Hexa';
import { Clip, Shot } from './Media';
import { Lnks, Tile } from './Parts';
import { Vws } from './Views';

const Sngl = ({ text, children }: { text?: string; children: ReactNode }) => (
  <div className="single" data-told={text ? '' : undefined}>
    {text && <p data-calm>{text}</p>}
    {children}
  </div>
);

function Scn(rel: Rel) {
  const { slug, ttl: titl, sent: sntn, role, evid: evdn, mark, vws: view, vid: vd } = rel;
  return (
    <article id={`work-${slug}`} className="release" aria-labelledby={`work-${slug}-title`}>
      <div className="release-title" data-calm>
        {mark && <Tile mark={mark} />}
        <h3 translate="no" id={`work-${slug}-title`}>{titl}</h3>
      </div>
      <div className="release-copy" data-calm>
        <p>{sntn}</p>
        <p className="release-role">{role}</p>
      </div>
      {view && view.length > 1 && <Vws vws={view} slug={slug} mark={mark} />}
      {view?.length === 1 && (
        <Sngl text={view[0].text}>
          <Shot {...view[0]} />
        </Sngl>
      )}
      {vd && (
        <Sngl text={vd.text}>
          <Clip {...vd} />
        </Sngl>
      )}
      {!view && !vd && <Byts {...rel} />}
      <div className="release-foot" data-calm>
        <p>{evdn}</p>
        <Lnks {...rel} />
      </div>
    </article>
  );
}

const Idx = ({ list }: { list: Rel[] }) => (
  <nav className="work-index" aria-label="Projects" data-calm>
    <ul>
      {list.map(({ slug, ttl: titl, kind }) => (
        <li key={slug}>
          <a className="text-link" href={`#work-${slug}`}>
            {titl}
          </a>
          <span>{kind}</span>
        </li>
      ))}
    </ul>
  </nav>
);

export function Work({ list }: { list: Rel[] }) {
  return (
    <section id="work" className="work shell" aria-labelledby="work-heading">
      <h2 id="work-heading" data-calm>
        Work
      </h2>
      {list.length > 2 && <Idx list={list} />}
      {list.map((item, plc) => {
        if (item.slug === 'hexiar') return <Hexa key={item.slug} {...item} />;
        const form = frof(item, plc);
        return form === 'scene' ? <Scn key={item.slug} {...item} /> : <Ent key={item.slug} rel={item} form={form} />;
      })}
    </section>
  );
}
