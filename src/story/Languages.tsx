import { Fragment, useRef, type CSSProperties } from 'react';
import { BYTS, lngs } from '../content/machine';
import { mach } from '../content/public';
import { Pros } from '../ui/Prose';
import { Icon } from './Icons';
import { bts, hex, lay, phrs } from './model';
import { useL } from './useLive';
import './story.css';

const pace = { '--len': bts.lngs.len, '--tail': bts.lngs.tail } as CSSProperties;

const Pcs = ({ of }: { of: ReturnType<typeof lay>[number] }) =>
  of.map((pc, i) =>
    typeof pc === 'string' ? pc : (
      <span key={i} className="run">
        {pc.map((tok, k) => (
          <span key={k} className={tok.core ? 't core' : 't'} data-number={/^\d/.test(tok.text) || undefined}>
            {tok.text}
          </span>
        ))}
      </span>
    ),
  );

function Src({ text }: { text: string }) {
  return (
    <pre translate="no" role="img" aria-label={text}>
      <code>
        {lay(text).map((line, i, all) => (
          <span key={i} className="line">
            {phrs(line).map((phrs, n) => (
              <Fragment key={n}>
                {n === 1 && <wbr />}
                <span className={n % 2 ? 'sum' : undefined}>
                  <Pcs of={phrs} />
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

export function Lngs() {
  const root = useRef<HTMLElement>(null);
  useL(root, 'lng');

  return (
    <section ref={root} id="languages" className="tongues shell" style={pace} aria-labelledby="languages-heading">
      <div className="tongues-head" data-calm>
        <h2 id="languages-heading">{mach.ttl}</h2>
        <p>
          <Pros>{mach.text}</Pros>
        </p>
      </div>
      <div className="tongues-body">
        <div className="sources" data-calm>
          {lngs.map(({ name, src: sour }) => (
            <figure key={name} className="source">
              <figcaption>
                <Icon of={name} />
                {name}
              </figcaption>
              <Src text={sour} />
            </figure>
          ))}
        </div>
        <div className="tongues-bytes" data-calm>
          <p className="bytes" translate="no">
            {BYTS.map((b, i) => (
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
