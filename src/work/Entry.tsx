import { useEffect, useRef } from 'react';
import type { Release } from '../content/project';
import { Prose } from '../ui/Prose';
import { Bytes } from './Bytes';
import { Clip, Shot } from './Media';
import { Links, Tile } from './Parts';

const list = (items: string[]) => (items.length < 2 ? items.join() : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);

/** What it is, where it runs, what it is made of, and whether there is anything to download. */
const facts = ({ kind, platform, made, status }: Release) =>
  `${kind} for ${platform}, in ${list(made)}.${status === 'source' ? ' Source only, there is no download.' : ''}`;

/** The name arrives as its bytes, and what stands beside it is uncovered out of them. */
function useArrival() {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    let stop: (() => void) | undefined;
    let left = false;
    import('./arrive').then(
      ({ arrive }) => {
        if (!left) stop = arrive(ref.current!);
      },
      () => {},
    );
    return () => {
      left = true;
      stop?.();
    };
  }, []);
  return ref;
}

export function Entry({ release, form }: { release: Release; form: 'entry' | 'line' }) {
  const ref = useArrival();
  const { slug, title, sentence, role, evidence, mark, views, video } = release;
  const text = video?.text ?? (views?.length === 1 ? views[0].text : undefined);
  return (
    <article ref={ref} id={`work-${slug}`} className={form === 'line' ? 'brief' : 'entry'} aria-labelledby={`work-${slug}-title`}>
      <div className="named" data-calm>
        {mark && <Tile mark={mark} />}
        <div className="name">
          <h3 translate="no" id={`work-${slug}-title`}>{title}</h3>
        </div>
      </div>
      <div className="entry-copy" data-calm>
        <p className="entry-sentence">{sentence}</p>
        <p>
          <Prose>{facts(release)}</Prose>
        </p>
        {form === 'entry' && <p>{role}</p>}
        <p>{evidence}</p>
        <Links {...release} />
      </div>
      {form === 'entry' && (
        <div className="entry-show" data-pair={views?.length === 2 ? '' : undefined}>
          {!views && !video && <Bytes {...release} />}
          {views?.map((view) => (
            <div key={view.src} className="uncover">
              <Shot {...view} />
            </div>
          ))}
          {video && <Clip {...video} />}
          {text && <p data-calm>{text}</p>}
        </div>
      )}
    </article>
  );
}
