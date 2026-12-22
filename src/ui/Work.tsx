import { useRef } from 'react';
import type { Picture, Release } from '../content/public';
import { GlassPanel } from '../glass';
import { Chip } from './Chip';
import { Icon } from './Icon';
import { useStage } from './useStage';

const Shot = ({ src, alt, width, height }: Picture) => (
  <picture>
    <source srcSet={`${src}.avif`} type="image/avif" />
    <img src={`${src}.webp`} alt={alt} width={width} height={height} loading="lazy" decoding="async" />
  </picture>
);

/** What a project's frame shows before its first picture. */
const openings: Record<string, typeof Chip> = { wipey: Chip };

function Views({ views, slug }: { views: NonNullable<Release['views']>; slug: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useStage(ref);
  const Opening = openings[slug];
  return (
    <div ref={ref} className="stage">
      <div className="scene">
        <ol className="views" data-calm>
          {views.map(({ text }) => (
            <li key={text}>{text}</li>
          ))}
        </ol>
        <div className="frame">
          <Shot {...views[0]} />
          {Opening && <Opening />}
          {views.slice(1).map((view) => (
            <Shot key={view.src} {...view} />
          ))}
          <GlassPanel over data-moving="" className="wiper" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}

function Project({ slug, title, sentence, role, url, site, evidence, image, mark, views }: Release) {
  return (
    <article id={`work-${slug}`} className="release" aria-labelledby={`work-${slug}-title`}>
      <div className="release-title" data-calm>
        {mark && (
          <svg className="app-icon" viewBox="0 0 256 256" aria-hidden="true">
            <rect width="256" height="256" rx="58" />
            <path d={mark} transform="translate(45 45) scale(0.648)" />
          </svg>
        )}
        <h3 id={`work-${slug}-title`}>{title}</h3>
      </div>
      <div className="release-copy" data-calm>
        <p>{sentence}</p>
        <p className="release-role">{role}</p>
      </div>
      {views && <Views views={views} slug={slug} />}
      {!views && image && (
        <div className="release-image">
          <Shot {...image} />
        </div>
      )}
      <div className="release-foot" data-calm>
        <p>{evidence}</p>
        <p className="release-links">
          {site && (
            <a className="text-link" href={site}>
              {site.replace(/^https:\/\/|\/$/g, '')}
              <Icon name="page" />
            </a>
          )}
          <a className="text-link" href={url} aria-label={`Source for ${title}`}>
            Source
            <Icon name="code" />
          </a>
        </p>
      </div>
    </article>
  );
}

export function Work({ items }: { items: Release[] }) {
  return (
    <section id="work" className="work shell" aria-labelledby="work-heading">
      <h2 id="work-heading" data-calm>
        Work
      </h2>
      {items.map((item) => (
        <Project key={item.slug} {...item} />
      ))}
    </section>
  );
}
