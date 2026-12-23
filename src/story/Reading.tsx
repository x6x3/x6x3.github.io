import { useRef, type CSSProperties, type ReactNode } from 'react';
import { KEY, inss } from '../content/machine';
import { prac, read } from '../content/public';
import { WAVE } from '../mark/geometry';
import { Prsn } from '../mark/Person';
import { THIN, bts, hex, prts } from './model';
import { Tool } from './Tools';
import { useL } from './useLive';
import { ord, sent, told, trac, wait } from './words';
import './story.css';

const [stat, rtim, tool] = prac;

const pace = ({ lap, len, text, left }: (typeof bts)['stic']) =>
  ({ '--lap': lap, '--len': len, '--text': text, '--left': left }) as CSSProperties;

function Wrds({ of, note, children }: { of: (typeof prac)[number]; note: string; children?: ReactNode }) {
  return (
    <div className="part-words">
      {children}
      <div className="part-copy" data-calm>
        <h3>{of.ttl}</h3>
        <p>{of.text}</p>
        <p className="part-using">{of.usng}</p>
        <p className="part-note">{note}</p>
      </div>
    </div>
  );
}

function Ins({ at }: { at: number }) {
  const [prev, next] = prts[at];
  return (
    <>
      <code className="ins" translate="no">
        {prev}
        {next !== undefined && <b className="key">0x{hex(KEY)}</b>}
        {next}
      </code>
      <span className="means">{inss[at].mean}</span>
    </>
  );
}

const Crss = () => (
  <span className="cross" aria-hidden="true">
    <svg viewBox="0 0 4 1" preserveAspectRatio="none" fill="none" stroke="currentColor">
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M${i + 0.5} 0C${i + 0.5} .5 ${3.5 - i} .5 ${3.5 - i} 1`} vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  </span>
);

const Dec = () => (
  <figure className="part-figure decode" data-calm>
    <ol>
      {inss.map(({ byts: byt }, i) => (
        <li key={i}>
          <code className="mem" translate="no">
            {byt.map((b, k) => (
              <span key={k}>
                <span className="b">{hex(b)}</span>{' '}
              </span>
            ))}
          </code>
          <Crss />
          <code className="enc" translate="no">
            {[...byt].reverse().map((b, k) => (
              <span key={k}>
                <span className="b">{hex(b)}</span>
              </span>
            ))}
          </code>
          <span className="head">
            <Ins at={i} />
          </span>
        </li>
      ))}
    </ol>
    <figcaption>{ord}</figcaption>
  </figure>
);

const runs = sent.map((byte) => ({ byte, told: told(byte) }));

const Trac = () => (
  <div className="part-figure trace" data-calm>
    <div className="floors" role="table" aria-label={trac}>
      {[-1, 0, 1, 2].map((at, row) => (
        <div key={at} className="floor" role="row">
          <span className="head" role="rowheader">
            {at < 0 ? (
              <>
                <code className="ins" translate="no">w0</code>
                <span className="means">{wait}</span>
              </>
            ) : (
              <Ins at={at} />
            )}
          </span>
          {runs.map(({ byte, told }) => (
            <span key={byte} className={row === 3 ? 'cell last' : 'cell'} role="cell" data-match={byte === KEY || undefined}>
              {row === 3 && (
                <span className="walker" aria-hidden="true">
                  <span className="carried">
                    <code translate="no">0x{hex(byte)}</code>
                    <code translate="no">{told[3].state}</code>
                  </span>
                  <Prsn pose={WAVE} view={THIN} />
                </span>
              )}
              <span className="told">
                <code translate="no">{told[row].state}</code>
                {told[row].says && <span>{told[row].says}</span>}
              </span>
            </span>
          ))}
          <span className="ground" aria-hidden="true" />
        </div>
      ))}
    </div>
  </div>
);

export function Read() {
  const root = useRef<HTMLElement>(null);
  useL(root, 'read');

  return (
    <section ref={root} id="practice" className="reading shell" style={pace(bts.stic)} aria-labelledby="practice-heading">
      <div className="part">
        <Wrds of={stat} note={read.stic}>
          <h2 id="practice-heading" data-calm>
            How I read software
          </h2>
        </Wrds>
        <Dec />
      </div>
      <div className="part" style={pace(bts.rtim)}>
        <Wrds of={rtim} note={read.rtim} />
        <Trac />
      </div>
      <Tool of={tool} pace={pace(bts.tool)} />
    </section>
  );
}
