import { useRef, type CSSProperties } from 'react';
import { BYTES, languages } from '../content/machine';
import { machine } from '../content/public';
import { Icon } from './Icons';
import { beats, hex, layout } from './model';
import { useLive } from './useLive';
import './story.css';

const pace = { '--length': beats.languages.length, '--tail': beats.languages.tail } as CSSProperties;

function Source({ text }: { text: string }) {
  return (
    <pre>
      <code>
        {layout(text).map((line, i, all) => (
          <span key={i} className="line">
            {line.map((piece, j) =>
              typeof piece === 'string' ? piece : (
                <span key={j} className="run">
                  {piece.map((token, k) => (
                    <span key={k} className={token.core ? 't core' : 't'} data-number={/^\d/.test(token.text) || undefined}>
                      {token.text}
                    </span>
                  ))}
                </span>
              ),
            )}
            {i < all.length - 1 && '\n'}
          </span>
        ))}
      </code>
    </pre>
  );
}

export function Languages() {
  const root = useRef<HTMLElement>(null);
  useLive(root, 'languages');

  return (
    <section ref={root} id="languages" className="tongues shell" style={pace} aria-labelledby="languages-heading">
      <div className="tongues-head" data-calm>
        <h2 id="languages-heading">{machine.title}</h2>
        <p>{machine.text}</p>
      </div>
      <div className="tongues-body">
        <div className="sources" data-calm>
          {languages.map(({ name, source }) => (
            <figure key={name} className="source">
              <figcaption>
                <Icon of={name} />
                {name}
              </figcaption>
              <Source text={source} />
            </figure>
          ))}
        </div>
        <div className="tongues-bytes" data-calm>
          <p className="bytes">
            {BYTES.map((b, i) => (
              <span key={i}>
                <span className="b">{hex(b)}</span>{' '}
              </span>
            ))}
          </p>
        </div>
      </div>
    </section>
  );
}
