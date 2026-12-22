import { Fragment, useRef, type CSSProperties } from 'react';
import { BYTES, languages } from '../content/machine';
import { machine } from '../content/public';
import { Prose } from '../ui/Prose';
import { Icon } from './Icons';
import { beats, hex, layout, phrases } from './model';
import { useLive } from './useLive';
import './story.css';

const pace = { '--length': beats.languages.length, '--tail': beats.languages.tail } as CSSProperties;

const Pieces = ({ of }: { of: ReturnType<typeof layout>[number] }) =>
  of.map((piece, i) =>
    typeof piece === 'string' ? piece : (
      <span key={i} className="run">
        {piece.map((token, k) => (
          <span key={k} className={token.core ? 't core' : 't'} data-number={/^\d/.test(token.text) || undefined}>
            {token.text}
          </span>
        ))}
      </span>
    ),
  );

function Source({ text }: { text: string }) {
  return (
    <pre translate="no" role="img" aria-label={text}>
      <code>
        {layout(text).map((line, i, all) => (
          <span key={i} className="line">
            {phrases(line).map((phrase, n) => (
              <Fragment key={n}>
                {n === 1 && <wbr />}
                <span className={n % 2 ? 'sum' : undefined}>
                  <Pieces of={phrase} />
                </span>
              </Fragment>
            ))}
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
        <p>
          <Prose>{machine.text}</Prose>
        </p>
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
          <p className="bytes" translate="no">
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
