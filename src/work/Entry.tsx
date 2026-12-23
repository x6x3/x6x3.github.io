import { useEffect, useRef } from 'react';
import { tall, type Rel } from '../content/project';
import { Pros } from '../ui/Prose';
import { Byts } from './Bytes';
import { Clip, Shot, size } from './Media';
import { Lnks, Tile } from './Parts';

const list = (list: string[]) => (list.length < 2 ? list.join() : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`);

const fact = ({ kind, plat: pltf, made, stat: sts }: Rel) =>
  `${kind} for ${pltf}, in ${list(made)}.${sts === 'source' ? ' Source only, there is no download.' : ''}`;

function useR() {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    let stop: (() => void) | undefined;
    let left = false;
    import('./arrive').then(
      ({ come: arv }) => {
        if (!left) stop = arv(ref.current!);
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

export function Ent({ rel, form }: { rel: Rel; form: 'entry' | 'line' }) {
  const ref = useR();
  const { slug, ttl: titl, sent: sntn, role, evid: evdn, mark, vws: vie, vid: vd } = rel;
  const text = vd?.text ?? (vie?.length === 1 ? vie[0].text : undefined);
  return (
    <article ref={ref} id={`work-${slug}`} className={form === 'line' ? 'brief' : 'entry'} aria-labelledby={`work-${slug}-title`}>
      <div className="named" data-calm>
        {mark && <Tile mark={mark} />}
        <div className="name">
          <h3 translate="no" id={`work-${slug}-title`}>{titl}</h3>
        </div>
      </div>
      <div className="entry-copy" data-calm>
        <p className="entry-sentence">{sntn}</p>
        <p>
          <Pros>{fact(rel)}</Pros>
        </p>
        {form === 'entry' && <p>{role}</p>}
        <p>{evdn}</p>
        <Lnks {...rel} />
      </div>
      {form === 'entry' && (
        <div className="entry-show" data-pair={vie?.length === 2 ? '' : undefined}>
          {!vie && !vd && <Byts {...rel} />}
          {vie?.map((view) => (
            <div key={view.src} className="uncover" data-tall={tall(view) || undefined} style={size(view)}>
              <div>
                <Shot {...view} />
              </div>
            </div>
          ))}
          {vd && <Clip {...vd} />}
          {text && <p data-calm>{text}</p>}
        </div>
      )}
    </article>
  );
}
