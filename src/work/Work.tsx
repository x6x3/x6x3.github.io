import type { ReactNode } from 'react';
import { formOf, type Release } from '../content/project';
import { Bytes } from './Bytes';
import { Entry } from './Entry';
import { Clip, Shot } from './Media';
import { Links, Tile } from './Parts';
import { Views } from './Views';

/** One picture or a video beside its line, or the bytes when there is neither. */
const Single = ({ text, children }: { text?: string; children: ReactNode }) => (
  <div className="single" data-told={text ? '' : undefined}>
    {text && <p data-calm>{text}</p>}
    {children}
  </div>
);

function Scene(release: Release) {
  const { slug, title, sentence, role, evidence, mark, views, video } = release;
  return (
    <article id={`work-${slug}`} className="release" aria-labelledby={`work-${slug}-title`}>
      <div className="release-title" data-calm>
        {mark && <Tile mark={mark} />}
        <h3 translate="no" id={`work-${slug}-title`}>{title}</h3>
      </div>
      <div className="release-copy" data-calm>
        <p>{sentence}</p>
        <p className="release-role">{role}</p>
      </div>
      {views && views.length > 1 && <Views views={views} slug={slug} mark={mark} />}
      {views?.length === 1 && (
        <Single text={views[0].text}>
          <Shot {...views[0]} />
        </Single>
      )}
      {video && (
        <Single text={video.text}>
          <Clip {...video} />
        </Single>
      )}
      {!views && !video && <Bytes {...release} />}
      <div className="release-foot" data-calm>
        <p>{evidence}</p>
        <Links {...release} />
      </div>
    </article>
  );
}

/** From three projects on, their names stand beside the heading. */
const Index = ({ items }: { items: Release[] }) => (
  <nav className="work-index" aria-label="Projects" data-calm>
    <ul>
      {items.map(({ slug, title, kind }) => (
        <li key={slug}>
          <a className="text-link" href={`#work-${slug}`}>
            {title}
          </a>
          <span>{kind}</span>
        </li>
      ))}
    </ul>
  </nav>
);

export function Work({ items }: { items: Release[] }) {
  return (
    <section id="work" className="work shell" aria-labelledby="work-heading">
      <h2 id="work-heading" data-calm>
        Work
      </h2>
      {items.length > 2 && <Index items={items} />}
      {items.map((item, place) => {
        const form = formOf(item, place);
        return form === 'scene' ? <Scene key={item.slug} {...item} /> : <Entry key={item.slug} release={item} form={form} />;
      })}
    </section>
  );
}
