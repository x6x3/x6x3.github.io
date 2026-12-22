import type { Release } from '../content/public';

export function Work({ items }: { items: Release[] }) {
  return (
    <section id="work" className="work shell" aria-labelledby="work-heading">
      <h2 id="work-heading" data-calm>Work</h2>
      {items.map(({ slug, title, sentence, role, url, evidence, image }) => (
        <article key={slug} id={`work-${slug}`} className={image ? 'release with-image' : 'release'} aria-labelledby={`work-${slug}-title`}>
          <div className="release-copy" data-calm>
            <h3 id={`work-${slug}-title`}>{title}</h3>
            <p>{sentence}</p>
            <p className="release-role">{role}</p>
            <details>
              <summary>Details</summary>
              <p>{evidence}</p>
            </details>
            <a className="text-link" href={url} aria-label={`Source for ${title}`}>
              Source
            </a>
          </div>
          {image && (
            <div className="glass release-image">
              <img {...image} loading="lazy" decoding="async" />
            </div>
          )}
        </article>
      ))}
    </section>
  );
}
